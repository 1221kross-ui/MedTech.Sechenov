#!/usr/bin/env python3
"""Rebuild all editorial pages and shared navigation with one canonical origin."""
from pathlib import Path
import argparse, re, subprocess, sys
p=argparse.ArgumentParser();p.add_argument('--site-url',default='https://medtech.sechenov.ru');a=p.parse_args()
if not re.fullmatch(r'https://[A-Za-z0-9.-]+',a.site_url):p.error('Use an HTTPS origin without a trailing slash')
for script in ['build_audiences.py','build_services.py']:
    subprocess.run([sys.executable,str(Path(__file__).with_name(script)),'--site-url',a.site_url],check=True)
