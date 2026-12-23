# -*- coding: utf-8 -*-
"""独立后台起服务到 8768 端口，供手动验收。"""
import sys
from pathlib import Path

deps = Path(__file__).resolve().parent / ".localdeps"
if deps.is_dir():
    sys.path.insert(0, str(deps))
import uvicorn
from serving.app import app

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8768, log_level="warning", workers=1)
