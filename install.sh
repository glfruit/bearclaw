#!/bin/bash
# BearClaw Quick Install Script
# "Once BearClaw grips your content, it never lets go." 🐻🦞

set -e

echo ""
echo "═══════════════════════════════════════════════"
echo "🐻🦞 BearClaw - Reliable Bear Blog Publisher"
echo "═══════════════════════════════════════════════"
echo ""
echo "Installing BearClaw to OpenClaw..."
echo ""

# Check for required files
if [[ ! -f "SKILL.md" ]] || [[ ! -f "bearclaw.js" ]]; then
    echo "❌ Error: SKILL.md or bearclaw.js not found"
    echo "Please run this script from the bearclaw-skill directory"
    exit 1
fi

# Determine installation path
DEFAULT_PATH="$HOME/.openclaw/skills/bearclaw"
echo "Installation path: $DEFAULT_PATH"
read -p "Use this path? (y/n, default: y): " use_default
use_default=${use_default:-y}

if [[ "$use_default" == "n" || "$use_default" == "N" ]]; then
    read -p "Enter custom path: " INSTALL_PATH
    INSTALL_PATH="${INSTALL_PATH/#\~/$HOME}"
else
    INSTALL_PATH="$DEFAULT_PATH"
fi

echo ""
echo "📁 Creating directory: $INSTALL_PATH"
mkdir -p "$INSTALL_PATH"

echo "📄 Copying SKILL.md..."
cp SKILL.md "$INSTALL_PATH/"

echo "📄 Copying bearclaw.js..."
cp bearclaw.js "$INSTALL_PATH/"

echo ""
echo "✅ BearClaw installed successfully!"
echo ""
echo "═══════════════════════════════════════════════"
echo "🚀 Next Steps"
echo "═══════════════════════════════════════════════"
echo ""
echo "1. Restart OpenClaw (if running)"
echo ""
echo "2. Log in to Bear Blog in Chrome:"
echo "   • Open https://bearblog.dev"
echo "   • Log in to your account"
echo "   • Keep the tab open"
echo ""
echo "3. (Optional) Configure environment variables:"
echo "   export BEARCLAW_TIMEOUT=30000"
echo "   export BEARCLAW_DEBUG=true"
echo "   export BEARCLAW_MAX_RETRIES=3"
echo ""
echo "4. Test BearClaw:"
echo '   Say: "Create a Bear Blog post titled Test"'
echo ""
echo "═══════════════════════════════════════════════"
echo "📚 Documentation"
echo "═══════════════════════════════════════════════"
echo ""
echo "• README.md - Quick start guide"
echo "• SKILL.md - Complete API reference"
echo "• CHANGELOG.md - Version history"
echo ""
echo "═══════════════════════════════════════════════"
echo "🐛 Troubleshooting"
echo "═══════════════════════════════════════════════"
echo ""
echo "Enable debug mode:"
echo "  export BEARCLAW_DEBUG=true"
echo ""
echo "Check screenshots:"
echo "  ls -lt /tmp/bearclaw-*.png"
echo ""
echo "Common issues:"
echo "  • NOT_LOGGED_IN → Log in to Bear Blog first"
echo "  • SESSION_EXPIRED → Refresh and re-login"
echo "  • Element not found → Enable debug, check screenshots"
echo ""
echo "═══════════════════════════════════════════════"
echo ""
echo "🎉 Installation complete!"
echo ""
echo "BearClaw is ready to grip your content firmly! 🐻🦞"
echo ""
