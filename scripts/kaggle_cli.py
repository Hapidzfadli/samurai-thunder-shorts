"""Kaggle CLI lewat proxy: token asli disisipkan proxy, jadi pemeriksaan token lokal dilewati."""
import os, sys
os.environ.setdefault("KAGGLE_API_TOKEN", "KGAT_" + "0" * 32)
from kaggle.api.kaggle_api_extended import KaggleApi
KaggleApi._introspect_token = lambda self, t: os.environ.get("KAGGLE_USERNAME", "me")
from kaggle.cli import main
sys.exit(main())
