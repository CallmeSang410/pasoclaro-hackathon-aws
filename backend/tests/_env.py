"""Shared test setup: import this before `app`. Unit tests never call AWS."""

import os
import sys

os.environ.setdefault("BUCKET_NAME", "test")
os.environ.setdefault("TABLE_NAME", "test")
os.environ.setdefault("AWS_DEFAULT_REGION", "us-east-2")
# Fake creds stop boto3 from resolving the real credential chain when app.py creates its clients.
os.environ["AWS_ACCESS_KEY_ID"] = "testing"
os.environ["AWS_SECRET_ACCESS_KEY"] = "testing"
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))
