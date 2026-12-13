import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.pop("GEMINI_API_KEY", None)  # tests never call the network
os.environ["RATE_LIMIT_PER_MIN"] = "100000"
os.environ["LLM_RATE_LIMIT_PER_MIN"] = "100000"
