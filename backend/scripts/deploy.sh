#!/usr/bin/env bash
# Idempotent deploy of the PasoClaro backend (Lambda + HTTP API) with plain AWS CLI.
# Safe to re-run: creates what is missing, updates what exists.
set -euo pipefail

export AWS_REGION=us-east-2 AWS_DEFAULT_REGION=us-east-2
# The account ID and bucket name are not written in the repo: the account comes from the current AWS
# credentials, and the bucket from BUCKET_NAME or, if unset, from the Lambda that is already deployed.
ACCOUNT="${ACCOUNT_ID:-$(aws sts get-caller-identity --query Account --output text)}"
FN=pasoclaro-api
ROLE=pasoclaro-api-role
API_NAME=pasoclaro-api
BUCKET="${BUCKET_NAME:-$(aws lambda get-function-configuration --function-name "$FN" \
  --query 'Environment.Variables.BUCKET_NAME' --output text 2>/dev/null || true)}"
if [[ -z "$BUCKET" || "$BUCKET" == "None" ]]; then
  echo "Set BUCKET_NAME (no deployed Lambda to read it from): BUCKET_NAME=<bucket> $0" >&2
  exit 1
fi
TABLE=PasoClaro
MODEL_ID=us.amazon.nova-lite-v1:0
THROTTLE_RATE=5
THROTTLE_BURST=10
# Routes wired to the Lambda. Add the rest here as they get implemented.
ROUTES=("POST /documentos" "GET /documentos" "GET /documentos/{id}" "PUT /documentos/{id}" "DELETE /documentos/{id}" "PUT /documentos/{id}/progreso" "POST /documentos/{id}/preguntar" "POST /audio" "POST /traducir")

HERE="$(cd "$(dirname "$0")/.." && pwd)"
BUILD="$HERE/.build"
mkdir -p "$BUILD"

# IAM policies in backend/iam/ use <ACCOUNT_ID>, <REGION> and <BUCKET_NAME> placeholders: fill them in .build/.
render_policy() {
  sed -e "s|<ACCOUNT_ID>|$ACCOUNT|g" -e "s|<REGION>|$AWS_REGION|g" -e "s|<BUCKET_NAME>|$BUCKET|g" \
    "$HERE/iam/$1" > "$BUILD/$1"
}
render_policy trust-policy.json
render_policy permissions-policy.json

echo "== 1. IAM role"
if ! aws iam get-role --role-name "$ROLE" >/dev/null 2>&1; then
  aws iam create-role --role-name "$ROLE" \
    --assume-role-policy-document "file://$BUILD/trust-policy.json" >/dev/null
  echo "   role created; waiting for IAM propagation..."
  aws iam wait role-exists --role-name "$ROLE"
  sleep 10
fi
aws iam put-role-policy --role-name "$ROLE" --policy-name pasoclaro-api-permissions \
  --policy-document "file://$BUILD/permissions-policy.json"
ROLE_ARN="arn:aws:iam::$ACCOUNT:role/$ROLE"

echo "== 2. Package code"
rm -f "$BUILD/function.zip"
(cd "$HERE/src" && zip -qr "$BUILD/function.zip" . -x '__pycache__/*')

echo "== 3. Lambda function"
ENV="Variables={BUCKET_NAME=$BUCKET,TABLE_NAME=$TABLE,MODEL_ID=$MODEL_ID}"
if aws lambda get-function --function-name "$FN" >/dev/null 2>&1; then
  aws lambda update-function-code --function-name "$FN" \
    --zip-file "fileb://$BUILD/function.zip" >/dev/null
  aws lambda wait function-updated-v2 --function-name "$FN"
  aws lambda update-function-configuration --function-name "$FN" \
    --timeout 60 --memory-size 512 --environment "$ENV" >/dev/null
else
  # Retry: a freshly created role can take a few seconds to be assumable by Lambda.
  for i in 1 2 3 4 5; do
    if aws lambda create-function --function-name "$FN" \
        --runtime python3.13 --architectures arm64 \
        --handler app.handler --role "$ROLE_ARN" \
        --zip-file "fileb://$BUILD/function.zip" \
        --timeout 60 --memory-size 512 --environment "$ENV" >/dev/null; then
      break
    fi
    echo "   create-function failed (attempt $i), retrying in 10s..."; sleep 10
  done
fi
aws lambda wait function-updated-v2 --function-name "$FN"
FN_ARN="arn:aws:lambda:$AWS_REGION:$ACCOUNT:function:$FN"

echo "== 4. HTTP API"
API_ID=$(aws apigatewayv2 get-apis --query "Items[?Name=='$API_NAME'].ApiId | [0]" --output text)
CORS='AllowOrigins=*,AllowMethods=GET,POST,PUT,DELETE,OPTIONS,AllowHeaders=*,MaxAge=300'
if [[ "$API_ID" == "None" || -z "$API_ID" ]]; then
  API_ID=$(aws apigatewayv2 create-api --name "$API_NAME" --protocol-type HTTP \
    --cors-configuration "$CORS" --query ApiId --output text)
else
  aws apigatewayv2 update-api --api-id "$API_ID" --cors-configuration "$CORS" >/dev/null
fi

INTEG_ID=$(aws apigatewayv2 get-integrations --api-id "$API_ID" \
  --query "Items[?IntegrationUri=='$FN_ARN'].IntegrationId | [0]" --output text)
if [[ "$INTEG_ID" == "None" || -z "$INTEG_ID" ]]; then
  INTEG_ID=$(aws apigatewayv2 create-integration --api-id "$API_ID" \
    --integration-type AWS_PROXY --integration-uri "$FN_ARN" \
    --payload-format-version 2.0 --timeout-in-millis 29000 \
    --query IntegrationId --output text)
fi

for R in "${ROUTES[@]}"; do
  EXISTS=$(aws apigatewayv2 get-routes --api-id "$API_ID" \
    --query "Items[?RouteKey=='$R'].RouteId | [0]" --output text)
  if [[ "$EXISTS" == "None" || -z "$EXISTS" ]]; then
    aws apigatewayv2 create-route --api-id "$API_ID" --route-key "$R" \
      --target "integrations/$INTEG_ID" >/dev/null
    echo "   route added: $R"
  fi
done

if ! aws apigatewayv2 get-stage --api-id "$API_ID" --stage-name '$default' >/dev/null 2>&1; then
  aws apigatewayv2 create-stage --api-id "$API_ID" --stage-name '$default' --auto-deploy >/dev/null
fi
# Throttling on the whole stage (applied on every deploy): protects Bedrock cost/quota.
aws apigatewayv2 update-stage --api-id "$API_ID" --stage-name '$default' \
  --default-route-settings "ThrottlingRateLimit=$THROTTLE_RATE,ThrottlingBurstLimit=$THROTTLE_BURST" >/dev/null
echo "   throttling: ${THROTTLE_RATE} req/s, burst ${THROTTLE_BURST}"

echo "== 5. Allow API Gateway to invoke the Lambda"
aws lambda add-permission --function-name "$FN" --statement-id apigw-invoke \
  --action lambda:InvokeFunction --principal apigateway.amazonaws.com \
  --source-arn "arn:aws:execute-api:$AWS_REGION:$ACCOUNT:$API_ID/*" >/dev/null 2>&1 \
  || echo "   (permission already present)"

API_URL="https://$API_ID.execute-api.$AWS_REGION.amazonaws.com"
echo "$API_URL" > "$BUILD/api_url.txt"
echo
echo "Deployed. API URL: $API_URL"
