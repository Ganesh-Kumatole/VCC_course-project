# ============================================================
# Frontend Dockerfile — Vanilla HTML/CSS/JS with Nginx
# ============================================================
# Supports dynamic BACKEND_URL injection via envsubst so the
# same image runs locally (docker-compose) and on IBM Cloud
# Code Engine without rebuilding.
# ============================================================

FROM nginx:alpine

# Install gettext for envsubst (substitutes $BACKEND_URL at startup)
RUN apk add --no-cache gettext

# Remove the default Nginx welcome page
RUN rm /etc/nginx/conf.d/default.conf

# Copy the nginx config TEMPLATE (contains ${BACKEND_URL})
# We store it as .template so Nginx doesn't try to load it directly.
COPY nginx.conf /etc/nginx/templates/app.conf.template

# Copy all static frontend files
COPY . /usr/share/nginx/html

# Default backend URL — works for local docker-compose.
# Override at deploy time for IBM Cloud Code Engine.
ENV BACKEND_URL=http://backend:3000

EXPOSE 80

# At container start: substitute ${BACKEND_URL} into the nginx
# config, then hand off to the standard Nginx entrypoint.
CMD ["/bin/sh", "-c", "envsubst '${BACKEND_URL}' < /etc/nginx/templates/app.conf.template > /etc/nginx/conf.d/app.conf && nginx -g 'daemon off;'"]
