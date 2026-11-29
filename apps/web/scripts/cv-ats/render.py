"""Renderiza un CV (HTML) a PDF y PNG con el Chrome instalado, para mirarlo.
Uso:  python apps/web/scripts/cv-ats/render.py <cv.html> <salida.pdf>   (necesita pymupdf: pip install pymupdf)
Muestra la cantidad de páginas (tiene que ser 1) y guarda un PNG al lado del PDF."""
import sys, subprocess, pathlib, os
html = pathlib.Path(sys.argv[1]).resolve()
out = sys.argv[2]
public = pathlib.Path(__file__).resolve().parents[2] / 'public' / 'cv-assets'
# las imágenes del CV son rutas del sitio (/cv-assets/...): fuera del sitio se apuntan al archivo
txt = html.read_text(encoding='utf8').replace('src="/cv-assets/', 'src="' + public.as_uri() + '/')
tmp = pathlib.Path(out).with_suffix('.html')
tmp.write_text(txt, encoding='utf8')
chrome = os.environ.get('CHROME_PATH', r'C:\Program Files\Google\Chrome\Application\chrome.exe')
subprocess.run([chrome, '--headless=new', '--no-pdf-header-footer', '--print-to-pdf=' + out, '--virtual-time-budget=5000', tmp.as_uri()], check=True, capture_output=True)
import pymupdf
d = pymupdf.open(out)
print('paginas', len(d))
d[0].get_pixmap(dpi=90).save(out.replace('.pdf', '.png'))
