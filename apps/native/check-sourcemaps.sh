#!/bin/bash
# check-sourcemaps.sh — Iterative loop to ensure expo export --web produces source maps
# Tries multiple strategies in order, stops at first success.

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

DIST_JS_DIR="dist/client/_expo/static/js/web"
METRO_CONFIG="metro.config.js"
METRO_CONFIG_BACKUP="metro.config.js.sourcemap.bak"

STRATEGIES=(
  "flag-only"
  "flag-and-noop-minifier"
  "flag-and-inline-sourcemap"
  "metro-serializer-sourcemap"
)

# ── Source map detection ────────────────────────────────────────────────────

check_has_sourcemaps() {
  local js_file="$1"
  local js_dir
  js_dir="$(dirname "$js_file")"
  local js_basename
  js_basename="$(basename "$js_file")"
  local map_file="${js_file}.map"

  echo "  JS file: $js_file"

  # Check 1: Does a .map file exist alongside the JS?
  local external_map_exists=false
  if [ -f "$map_file" ]; then
    local map_size
    map_size=$(wc -c < "$map_file" | tr -d ' ')
    echo "  External .map file: YES ($((map_size / 1024))KB)"
    external_map_exists=true
  else
    echo "  External .map file: NO"
  fi

  # Check 2: Does the JS file reference a sourceMappingURL?
  local has_sourcemap_ref=false
  if grep -q "//# sourceMappingURL=" "$js_file"; then
    local ref
    ref=$(grep "//# sourceMappingURL=" "$js_file" | tail -1)
    echo "  sourceMappingURL ref: YES"
    echo "    $ref"
    has_sourcemap_ref=true
  else
    echo "  sourceMappingURL ref: NO"
  fi

  # Check 3: Does the JS have inline source map (data URI)?
  local has_inline_map=false
  if grep -q "//# sourceMappingURL=data:application" "$js_file"; then
    echo "  Inline source map: YES"
    has_inline_map=true
  else
    echo "  Inline source map: NO"
  fi

  # Check 4: Validate the .map file has expected structure
  if [ "$external_map_exists" = true ]; then
    if head -c 100 "$map_file" | grep -q '"version"'; then
      echo "  .map file valid: YES (has version field)"
    else
      echo "  .map file valid: SUSPECT (no version field in first 100 bytes)"
    fi

    # Check if map has sources array
    if grep -q '"sources"' "$map_file"; then
      local source_count
      source_count=$(python3 -c "
import json, sys
with open('$map_file') as f:
    data = json.load(f)
    print(len(data.get('sources', [])))
" 2>/dev/null || echo "unknown")
      echo "  Source files in map: $source_count"
    fi
  fi

  # Success if we have either external map or inline map
  if [ "$external_map_exists" = true ] || [ "$has_inline_map" = true ]; then
    return 0 # has source maps
  fi
  return 1 # no source maps
}

find_largest_js() {
  if [ ! -d "$DIST_JS_DIR" ]; then
    echo ""
    return
  fi
  find "$DIST_JS_DIR" -name "*.js" -not -name "*.map" -exec ls -lS {} + 2>/dev/null | head -1 | awk '{print $NF}'
}

# ── Strategy: apply metro config + export flags ────────────────────────────

apply_strategy() {
  local strategy="$1"
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "Strategy: $strategy"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

  case "$strategy" in
    flag-only)
      echo "  expo export --source-maps with default metro config"
      cat > "$METRO_CONFIG" << 'METROEOF'
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
module.exports = withNativeWind(config, { input: "./global.css" });
METROEOF
      ;;

    flag-and-noop-minifier)
      echo "  expo export --source-maps + no-op minifier (preserves map passthrough)"
      cat > "$METRO_CONFIG" << 'METROEOF'
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
config.transformer.minifierPath = require.resolve("./metro-no-minify.js");
module.exports = withNativeWind(config, { input: "./global.css" });
METROEOF
      ;;

    flag-and-inline-sourcemap)
      echo "  expo export --source-maps + --no-minify + no-op minifier"
      cat > "$METRO_CONFIG" << 'METROEOF'
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
config.transformer.minifierPath = require.resolve("./metro-no-minify.js");
module.exports = withNativeWind(config, { input: "./global.css" });
METROEOF
      ;;

    metro-serializer-sourcemap)
      echo "  expo export --source-maps + explicit serializer sourceMapUrl"
      cat > "$METRO_CONFIG" << 'METROEOF'
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
config.transformer.minifierPath = require.resolve("./metro-no-minify.js");

// Explicitly request source maps from the serializer
config.serializer = {
  ...config.serializer,
  processModuleFilter: config.serializer?.processModuleFilter || (() => true),
};

module.exports = withNativeWind(config, { input: "./global.css" });
METROEOF
      ;;
  esac
}

run_export() {
  local strategy="$1"
  echo "  Running expo export --platform web --source-maps..."

  # Clean previous export
  rm -rf dist/client dist/server

  local flags="--source-maps"
  if [ "$strategy" = "flag-and-inline-sourcemap" ]; then
    flags="--source-maps --no-minify"
  fi

  if npx expo export --platform web --clear $flags 2>&1 | tail -25; then
    echo "  Export completed."
  else
    echo "  ERROR: Export failed!"
    return 1
  fi
}

# ── Main loop ───────────────────────────────────────────────────────────────

# Backup original config
cp "$METRO_CONFIG" "$METRO_CONFIG_BACKUP"

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║  Source Map Check — expo export --platform web              ║"
echo "╠══════════════════════════════════════════════════════════════╣"
echo "║  Strategies: ${#STRATEGIES[@]} (verify-first, stop on success)          ║"
echo "╚══════════════════════════════════════════════════════════════╝"

for strategy in "${STRATEGIES[@]}"; do
  apply_strategy "$strategy"
  run_export "$strategy" || continue

  js_file=$(find_largest_js)
  if [ -z "$js_file" ]; then
    echo "  WARNING: No JS files found in $DIST_JS_DIR"
    continue
  fi

  echo ""
  echo "  Checking for source maps..."
  if check_has_sourcemaps "$js_file"; then
    echo ""
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║  SUCCESS: Source maps are present!                          ║"
    echo "║  Strategy: $strategy"
    echo "╚══════════════════════════════════════════════════════════════╝"

    # Show all map files
    echo ""
    echo "  Source map files generated:"
    find "$DIST_JS_DIR" -name "*.map" -exec ls -lh {} \; 2>/dev/null || echo "  (inline only)"

    # Keep winning config, remove backup
    rm -f "$METRO_CONFIG_BACKUP"
    exit 0
  fi

  echo "  ❌ NO SOURCE MAPS — trying next strategy..."
done

# All strategies failed — restore original config
if [ -f "$METRO_CONFIG_BACKUP" ]; then
  cp "$METRO_CONFIG_BACKUP" "$METRO_CONFIG"
  rm -f "$METRO_CONFIG_BACKUP"
fi

echo ""
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║  ERROR: All strategies failed to produce source maps.       ║"
echo "║  Manual investigation required.                             ║"
echo "╚══════════════════════════════════════════════════════════════╝"
exit 1
