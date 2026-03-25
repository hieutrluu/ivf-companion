#!/bin/bash
# check-minification.sh — Verify-first loop to ensure expo export --web is not minified
# Tries multiple strategies in order, stops at first success.

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

DIST_JS_DIR="dist/client/_expo/static/js/web"
METRO_CONFIG="metro.config.js"
METRO_CONFIG_BACKUP="metro.config.js.bak"

STRATEGIES=("current" "no-minify-flag" "both" "terser-beautify")

# ── Minification detection ──────────────────────────────────────────────────

check_if_minified() {
  local js_file="$1"

  if [ ! -f "$js_file" ]; then
    echo "  ERROR: JS file not found: $js_file"
    return 0 # treat as minified (failed)
  fi

  local total_lines
  total_lines=$(wc -l < "$js_file" | tr -d ' ')
  local total_bytes
  total_bytes=$(wc -c < "$js_file" | tr -d ' ')

  if [ "$total_lines" -eq 0 ]; then
    echo "  ERROR: JS file is empty"
    return 0
  fi

  local avg_line_length=$((total_bytes / total_lines))
  local long_lines
  long_lines=$(awk 'length > 500' "$js_file" | wc -l | tr -d ' ')
  local long_line_pct=$((long_lines * 100 / total_lines))

  echo "  File: $js_file"
  echo "  Size: $((total_bytes / 1024))KB, Lines: $total_lines"
  echo "  Avg line length: $avg_line_length chars"
  echo "  Lines >500 chars: $long_lines / $total_lines ($long_line_pct%)"

  # Minified if avg line > 200 chars OR >5% of lines are >500 chars
  if [ "$avg_line_length" -gt 200 ] || [ "$long_line_pct" -gt 5 ]; then
    return 0 # minified
  fi
  return 1 # not minified
}

find_largest_js() {
  if [ ! -d "$DIST_JS_DIR" ]; then
    echo ""
    return
  fi
  # Find largest JS file in the export output
  find "$DIST_JS_DIR" -name "*.js" -exec ls -lS {} + 2>/dev/null | head -1 | awk '{print $NF}'
}

# ── Strategy: apply metro config ────────────────────────────────────────────

apply_strategy() {
  local strategy="$1"
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "Strategy: $strategy"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

  case "$strategy" in
    current)
      echo "  Using current metro.config.js (no-op minifier) as-is"
      # Restore original config if we modified it
      if [ -f "$METRO_CONFIG_BACKUP" ]; then
        cp "$METRO_CONFIG_BACKUP" "$METRO_CONFIG"
      else
        cp "$METRO_CONFIG" "$METRO_CONFIG_BACKUP"
      fi
      ;;

    no-minify-flag)
      echo "  Using default metro.config.js + --no-minify flag"
      # Remove custom minifier, use default config
      cat > "$METRO_CONFIG" << 'METROEOF'
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
module.exports = withNativeWind(config, { input: "./global.css" });
METROEOF
      ;;

    both)
      echo "  Using no-op minifier + --no-minify flag"
      # Restore no-op minifier config
      if [ -f "$METRO_CONFIG_BACKUP" ]; then
        cp "$METRO_CONFIG_BACKUP" "$METRO_CONFIG"
      fi
      ;;

    terser-beautify)
      echo "  Using metro-minify-terser with compress:false, mangle:false, beautify:true"
      cat > "$METRO_CONFIG" << 'METROEOF'
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
config.transformer.minifierPath = "metro-minify-terser";
config.transformer.minifierConfig = {
  compress: false,
  mangle: false,
  output: {
    beautify: true,
    comments: true,
  },
};
module.exports = withNativeWind(config, { input: "./global.css" });
METROEOF
      ;;
  esac
}

# ── Run export ──────────────────────────────────────────────────────────────

run_export() {
  local strategy="$1"
  echo "  Running expo export --platform web..."

  # Clean previous export
  rm -rf dist/client dist/server

  local extra_flags=""
  if [ "$strategy" = "no-minify-flag" ] || [ "$strategy" = "both" ]; then
    extra_flags="--no-minify"
  fi

  # Run export, capture exit code
  if npx expo export --platform web --clear $extra_flags 2>&1 | tail -20; then
    echo "  Export completed."
  else
    echo "  ERROR: Export failed!"
    return 1
  fi
}

# ── Main loop ───────────────────────────────────────────────────────────────

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║  Minification Check — expo export --platform web            ║"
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
  echo "  Checking minification..."
  if ! check_if_minified "$js_file"; then
    echo ""
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║  ✅ SUCCESS: Output is NOT minified                         ║"
    echo "║  Strategy: $strategy"
    echo "╚══════════════════════════════════════════════════════════════╝"

    # Restore backup if we have one (keep the winning config)
    if [ "$strategy" != "current" ] && [ -f "$METRO_CONFIG_BACKUP" ]; then
      echo ""
      echo "  NOTE: metro.config.js was modified for strategy '$strategy'."
      echo "  The winning config is now in metro.config.js."
      echo "  Original backed up to $METRO_CONFIG_BACKUP."
    fi
    # Clean up backup if current strategy won (no changes needed)
    if [ "$strategy" = "current" ] && [ -f "$METRO_CONFIG_BACKUP" ]; then
      rm -f "$METRO_CONFIG_BACKUP"
    fi
    exit 0
  fi

  echo "  ❌ MINIFIED — trying next strategy..."
done

# All strategies failed — restore original config
if [ -f "$METRO_CONFIG_BACKUP" ]; then
  cp "$METRO_CONFIG_BACKUP" "$METRO_CONFIG"
  rm -f "$METRO_CONFIG_BACKUP"
fi

echo ""
echo "╔══════════════════════════════════════════════════════════════╗"
echo "║  ❌ ERROR: All strategies failed to produce non-minified    ║"
echo "║  output. Manual investigation required.                     ║"
echo "╚══════════════════════════════════════════════════════════════╝"
exit 1
