#!/usr/bin/env bash
# =============================================================
# deploy-ibm.sh — Group01FinalProject → IBM Cloud Code Engine
# =============================================================
# Deploys backend (Node.js) + frontend (Nginx) as two separate
# Code Engine apps, using IBM Container Registry for images.
#
# PREREQUISITES (one-time setup — read before running):
#   1. Install IBM Cloud CLI:
#        curl -fsSL https://clis.cloud.ibm.com/install/linux | sh
#   2. Install plugins:
#        ibmcloud plugin install code-engine
#        ibmcloud plugin install container-registry
#   3. Make executable:
#        chmod +x deploy-ibm.sh
#
# USAGE:
#   ./deploy-ibm.sh
# =============================================================

set -euo pipefail

# ─────────────────────────────────────────────────────────────
# ✏️  CONFIGURATION — Edit these values once
# ─────────────────────────────────────────────────────────────

REGION="us-south"                    # IBM Cloud region
ICR_HOST="us.icr.io"                 # ICR host for us-south
ICR_NAMESPACE="group01-finalproject"  # Must be globally unique
CE_PROJECT="group01-finalproject"    # Code Engine project name
BACKEND_APP="group01-backend"        # Backend app name
FRONTEND_APP="group01-frontend"      # Frontend app name

BACKEND_IMAGE="${ICR_HOST}/${ICR_NAMESPACE}/backend:latest"
FRONTEND_IMAGE="${ICR_HOST}/${ICR_NAMESPACE}/frontend:latest"

# Path to the root of the project (where this script lives)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ─────────────────────────────────────────────────────────────
# Helper: print a section header
# ─────────────────────────────────────────────────────────────
section() { echo ""; echo "──────────────────────────────────────────────"; echo " $1"; echo "──────────────────────────────────────────────"; }

# ─────────────────────────────────────────────────────────────
# 0. PREFLIGHT CHECK
# ─────────────────────────────────────────────────────────────
echo ""
echo "=============================================="
echo "  Group01FinalProject → IBM Cloud Code Engine Deployer"
echo "=============================================="

# Check ibmcloud CLI is installed
if ! command -v ibmcloud &>/dev/null; then
  echo ""
  echo "❌  ibmcloud CLI not found."
  echo "    Install it first:"
  echo "    curl -fsSL https://clis.cloud.ibm.com/install/linux | sh"
  echo ""
  exit 1
fi

# Check Docker is running
if ! docker info &>/dev/null; then
  echo "❌  Docker daemon is not running. Start Docker Desktop first."
  exit 1
fi

echo "✅  ibmcloud CLI: $(ibmcloud version | head -1)"
echo "✅  Docker: running"

# ─────────────────────────────────────────────────────────────
# 1. LOGIN
# ─────────────────────────────────────────────────────────────
section "Step 1 — IBM Cloud Login"

ibmcloud login --sso -r "$REGION"
echo "✅  Logged in to IBM Cloud (region: ${REGION})"

# ─────────────────────────────────────────────────────────────
# 2. CREATE AN API KEY (used to authenticate Docker + Code Engine)
# ─────────────────────────────────────────────────────────────
section "Step 2 — Create/Retrieve IBM Cloud API Key"

API_KEY_NAME="group01-deploy-key"

# Delete old key if present (safe — we recreate it right after)
ibmcloud iam api-key-delete "$API_KEY_NAME" --force 2>/dev/null || true

# Create a fresh key and capture the value
API_KEY_VALUE=$(ibmcloud iam api-key-create "$API_KEY_NAME" \
  --output JSON | python3 -c "import sys,json; print(json.load(sys.stdin)['apikey'])")

echo "✅  API Key created: ${API_KEY_NAME}"

# ─────────────────────────────────────────────────────────────
# 3. CONTAINER REGISTRY SETUP
# ─────────────────────────────────────────────────────────────
section "Step 3 — Container Registry Setup"

ibmcloud plugin install container-registry -q -f 2>/dev/null || true

# Create ICR namespace (safe to run if it already exists)
ibmcloud cr namespace-add "$ICR_NAMESPACE" 2>/dev/null && \
  echo "✅  Namespace '${ICR_NAMESPACE}' created." || \
  echo "ℹ️   Namespace '${ICR_NAMESPACE}' already exists."

# Log Docker into ICR using the API key
echo "$API_KEY_VALUE" | docker login \
  --username iamapikey \
  --password-stdin \
  "$ICR_HOST"

echo "✅  Docker authenticated to ${ICR_HOST}"

# ─────────────────────────────────────────────────────────────
# 4. BUILD & PUSH DOCKER IMAGES
# ─────────────────────────────────────────────────────────────
section "Step 4 — Build & Push Docker Images (linux/amd64)"

echo "📦  Building backend..."
docker build \
  --platform linux/amd64 \
  -f "${SCRIPT_DIR}/backend/Dockerfile" \
  -t "$BACKEND_IMAGE" \
  "${SCRIPT_DIR}"

echo "📤  Pushing backend → ${BACKEND_IMAGE}"
docker push "$BACKEND_IMAGE"

echo ""
echo "📦  Building frontend..."
docker build \
  --platform linux/amd64 \
  -f "${SCRIPT_DIR}/frontend/Dockerfile" \
  -t "$FRONTEND_IMAGE" \
  "${SCRIPT_DIR}/frontend"

echo "📤  Pushing frontend → ${FRONTEND_IMAGE}"
docker push "$FRONTEND_IMAGE"

echo "✅  Both images pushed to ICR."

# ─────────────────────────────────────────────────────────────
# 5. CODE ENGINE PROJECT SETUP
# ─────────────────────────────────────────────────────────────
section "Step 5 — Code Engine Project"

ibmcloud plugin install code-engine -q -f 2>/dev/null || true

# Create project (idempotent)
# Auto-detect the account's default resource group name.
# On Trial accounts this is usually "Default", but it can vary.
RESOURCE_GROUP=$(ibmcloud resource groups --output json 2>/dev/null | \
  python3 -c "
import sys, json
rgs = json.load(sys.stdin)['resources']
# Prefer the group marked as default; fall back to the first one
default = next((r['name'] for r in rgs if r.get('default')), None)
print(default or rgs[0]['name'])
" 2>/dev/null || echo "Default")

ibmcloud target -g "$RESOURCE_GROUP"
echo "✅  Resource group targeted: ${RESOURCE_GROUP}"

# Select project (or create it if it genuinely doesn't exist yet)
if ibmcloud ce project select --name "$CE_PROJECT" 2>/dev/null; then
  echo "✅  Project '${CE_PROJECT}' selected."
else
  echo "🚀  Creating project '${CE_PROJECT}'..."
  ibmcloud ce project create --name "$CE_PROJECT"
  ibmcloud ce project select --name "$CE_PROJECT"
fi
echo "✅  Using project: ${CE_PROJECT}"

# Create a registry secret so Code Engine can pull images from ICR
ibmcloud ce secret delete --name icr-access --force 2>/dev/null || true
ibmcloud ce registry create \
  --name icr-access \
  --server "$ICR_HOST" \
  --username iamapikey \
  --password "$API_KEY_VALUE"
echo "✅  ICR pull secret created."

# ─────────────────────────────────────────────────────────────
# 6. DEPLOY BACKEND
# ─────────────────────────────────────────────────────────────
section "Step 6 — Deploy Backend"

# Read secrets from .env — skip PORT (Code Engine manages the port)
# and skip BASE_URL (we'll set it after we know the frontend URL).
ENV_ARGS=()
while IFS='=' read -r key value || [[ -n "$key" ]]; do
  # Skip blank lines and comments
  [[ -z "$key" || "$key" =~ ^[[:space:]]*# ]] && continue
  # Remove surrounding whitespace from key
  key="${key// /}"
  # Skip keys managed by the script
  [[ "$key" == "PORT" || "$key" == "BASE_URL" ]] && continue
  # Quote the value to handle special characters (@ in MongoDB URI, etc.)
  ENV_ARGS+=(--env "${key}=${value}")
done < "${SCRIPT_DIR}/.env"

# Deploy or update the backend app
if ibmcloud ce app get --name "$BACKEND_APP" &>/dev/null; then
  echo "ℹ️   Updating existing backend app..."
  ibmcloud ce app update \
    --name "$BACKEND_APP" \
    --image "$BACKEND_IMAGE" \
    --registry-secret icr-access \
    --port 3000 \
    --env NODE_ENV=production \
    "${ENV_ARGS[@]}" \
    --wait
else
  echo "🚀  Creating backend app..."
  ibmcloud ce app create \
    --name "$BACKEND_APP" \
    --image "$BACKEND_IMAGE" \
    --registry-secret icr-access \
    --port 3000 \
    --min-scale 1 \
    --max-scale 3 \
    --cpu 0.25 \
    --memory 0.5G \
    --env NODE_ENV=production \
    "${ENV_ARGS[@]}" \
    --wait
fi

# Get the backend's public URL
BACKEND_URL=$(ibmcloud ce app get --name "$BACKEND_APP" --output url)
echo ""
echo "✅  Backend live at: ${BACKEND_URL}"

# ─────────────────────────────────────────────────────────────
# 7. DEPLOY FRONTEND
# ─────────────────────────────────────────────────────────────
section "Step 7 — Deploy Frontend"

if ibmcloud ce app get --name "$FRONTEND_APP" &>/dev/null; then
  echo "ℹ️   Updating existing frontend app..."
  ibmcloud ce app update \
    --name "$FRONTEND_APP" \
    --image "$FRONTEND_IMAGE" \
    --registry-secret icr-access \
    --env "BACKEND_URL=${BACKEND_URL}" \
    --wait
else
  echo "🚀  Creating frontend app..."
  ibmcloud ce app create \
    --name "$FRONTEND_APP" \
    --image "$FRONTEND_IMAGE" \
    --registry-secret icr-access \
    --port 80 \
    --min-scale 1 \
    --max-scale 3 \
    --cpu 0.25 \
    --memory 0.25G \
    --env "BACKEND_URL=${BACKEND_URL}" \
    --wait
fi

FRONTEND_URL=$(ibmcloud ce app get --name "$FRONTEND_APP" --output url)
echo ""
echo "✅  Frontend live at: ${FRONTEND_URL}"

# ─────────────────────────────────────────────────────────────
# 8. SYNC BASE_URL BACK TO BACKEND
# ─────────────────────────────────────────────────────────────
section "Step 8 — Sync BASE_URL → Backend"

# BASE_URL must be the FRONTEND URL (what Google redirects to after login)
ibmcloud ce app update \
  --name "$BACKEND_APP" \
  --env "BASE_URL=${FRONTEND_URL}" \
  --wait

echo "✅  BASE_URL updated to: ${FRONTEND_URL}"

# ─────────────────────────────────────────────────────────────
# DONE
# ─────────────────────────────────────────────────────────────
echo ""
echo "=============================================="
echo "  🎉  Deployment Complete!"
echo "=============================================="
echo ""
echo "  🌐  Your App  →  ${FRONTEND_URL}"
echo "  🔧  Backend   →  ${BACKEND_URL}"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ⚠️  ACTION REQUIRED — Google OAuth Setup"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  Go to: https://console.cloud.google.com/apis/credentials"
echo "  → Edit your OAuth 2.0 Client ID → add these exactly:"
echo ""
echo "  Authorized JavaScript Origins:"
echo "    ${FRONTEND_URL}"
echo ""
echo "  Authorized Redirect URIs:"
echo "    ${BACKEND_URL}/auth/google/callback"
echo ""
echo "  Save → wait ~30 seconds → test login."
echo ""
