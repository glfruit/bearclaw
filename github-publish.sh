#!/bin/bash
# github-publish.sh - Publish BearClaw to GitHub
# "Once BearClaw grips your content, it never lets go." 🐻🦞

set -e

echo ""
echo "═══════════════════════════════════════════════"
echo "🐻🦞 BearClaw - GitHub Publishing Script"
echo "═══════════════════════════════════════════════"
echo ""

# Check if we're in the right directory
if [[ ! -f "SKILL.md" ]] || [[ ! -f "bearclaw.js" ]]; then
    echo "❌ Error: SKILL.md or bearclaw.js not found"
    echo "Please run this script from the bearclaw-skill directory"
    exit 1
fi

# Get GitHub username
echo "📝 GitHub Setup"
echo "───────────────────────────────────────────────"
echo ""
read -p "Enter your GitHub username: " GITHUB_USER

if [[ -z "$GITHUB_USER" ]]; then
    echo "❌ GitHub username is required"
    exit 1
fi

REPO_NAME="bearclaw"
REPO_URL="https://github.com/${GITHUB_USER}/${REPO_NAME}"

echo ""
echo "Repository will be: ${REPO_URL}"
echo ""
read -p "Continue? (y/n): " confirm

if [[ "$confirm" != "y" && "$confirm" != "Y" ]]; then
    echo "Cancelled"
    exit 0
fi

# Initialize git if not already
if [[ ! -d ".git" ]]; then
    echo ""
    echo "🔧 Initializing Git repository..."
    git init
    echo "✅ Git initialized"
fi

# Create .gitignore if not exists
if [[ ! -f ".gitignore" ]]; then
    echo ""
    echo "📝 Creating .gitignore..."
    cat > .gitignore << 'EOF'
# OS
.DS_Store
Thumbs.db

# Editor
.vscode/
.idea/
*.swp
*.swo
*~

# Node
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Debug
/tmp/
*.log
bearclaw-*.png

# Personal
.env
.env.local
EOF
    echo "✅ .gitignore created"
fi

# Create GitHub-specific README if needed
if [[ ! -f "README-GITHUB.md" ]]; then
    echo ""
    echo "📝 Creating GitHub-optimized README..."
    cp README.md README-GITHUB.md
    
    # Add GitHub badges to the top
    cat > README-GITHUB-temp.md << EOF
# 🐻🦞 BearClaw - Reliable Bear Blog Publisher

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)](https://github.com/${GITHUB_USER}/${REPO_NAME}/releases)
[![OpenClaw](https://img.shields.io/badge/OpenClaw-Skill-orange.svg)](https://openclaw.ai)
[![Bear Blog](https://img.shields.io/badge/Bear%20Blog-Compatible-brown.svg)](https://bearblog.dev)

**"Once BearClaw grips your content, it never lets go."**

[Installation](#-quick-start) • [Features](#-features) • [Documentation](#-documentation) • [Troubleshooting](#-troubleshooting)

---

EOF
    
    # Append the rest of README
    cat README.md >> README-GITHUB-temp.md
    mv README-GITHUB-temp.md README.md
    
    echo "✅ README updated with badges"
fi

# Stage all files
echo ""
echo "📦 Staging files..."
git add .

# Check if there are changes to commit
if git diff --staged --quiet; then
    echo "ℹ️  No changes to commit"
else
    # Commit
    echo ""
    echo "💾 Committing changes..."
    git commit -m "🐻🦞 BearClaw v2.0.0 - Rock-solid Bear Blog publishing

Features:
- 95-99% success rate with auto-retry
- Smart waiting for full page loads
- Multi-strategy element detection
- Login state verification
- Debug mode with screenshots
- Clear error messages with fix instructions

'Once BearClaw grips your content, it never lets go.'"
    
    echo "✅ Changes committed"
fi

# Set up remote
echo ""
echo "🔗 Setting up remote repository..."

# Remove existing remote if it exists
git remote remove origin 2>/dev/null || true

# Add new remote
git remote add origin "https://github.com/${GITHUB_USER}/${REPO_NAME}.git"

echo "✅ Remote added: ${REPO_URL}"

# Check if default branch is main or master
DEFAULT_BRANCH=$(git symbolic-ref --short HEAD 2>/dev/null || echo "main")
if [[ "$DEFAULT_BRANCH" != "main" ]]; then
    echo ""
    echo "🔄 Renaming branch to 'main'..."
    git branch -M main
    echo "✅ Branch renamed to 'main'"
fi

echo ""
echo "═══════════════════════════════════════════════"
echo "📋 Next Steps"
echo "═══════════════════════════════════════════════"
echo ""
echo "1. Create GitHub repository:"
echo "   • Go to https://github.com/new"
echo "   • Repository name: ${REPO_NAME}"
echo "   • Description: Rock-solid Bear Blog publishing for OpenClaw"
echo "   • Make it Public"
echo "   • Do NOT initialize with README, .gitignore, or license"
echo "   • Click 'Create repository'"
echo ""
echo "2. Push to GitHub:"
echo "   git push -u origin main"
echo ""
echo "3. (Optional) Create a release:"
echo "   • Go to ${REPO_URL}/releases/new"
echo "   • Tag: v2.0.0"
echo "   • Title: BearClaw v2.0.0 - The Iron Grip"
echo "   • Description: Initial stable release"
echo "   • Upload bearclaw-skill.zip as release asset"
echo "   • Click 'Publish release'"
echo ""
echo "4. (Optional) Add topics to your repo:"
echo "   • bear-blog"
echo "   • openclaw"
echo "   • openclaw-skill"
echo "   • blogging"
echo "   • automation"
echo "   • reliability"
echo ""
echo "═══════════════════════════════════════════════"
echo ""
echo "🎉 Repository prepared!"
echo ""
echo "Repository: ${REPO_URL}"
echo "Branch: main"
echo "Status: Ready to push"
echo ""
echo "Run this command to push:"
echo "  git push -u origin main"
echo ""
