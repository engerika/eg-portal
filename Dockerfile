# Portal da EG servido pelo Coolify (VPS própria). Só arquivos estáticos;
# o HTTPS é do Traefik do Coolify. Mesmo molde do eg-site.
FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/cabecalhos.conf /etc/nginx/cabecalhos.conf
COPY index.html entrar.js /usr/share/nginx/html/
COPY comum/ /usr/share/nginx/html/comum/
COPY nova-senha/ /usr/share/nginx/html/nova-senha/
COPY emails/ /usr/share/nginx/html/emails/
RUN chmod -R a+rX /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
