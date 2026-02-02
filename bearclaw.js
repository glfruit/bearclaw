// bearclaw.js - Rock-solid Bear Blog automation
// "Once BearClaw grips your content, it never lets go." 🐻🦞

/**
 * BearClaw - Reliable Bear Blog Publisher
 * 
 * Features:
 * - Smart waiting mechanisms for full page load
 * - Multi-strategy element detection (survives UI changes)
 * - Auto-retry with exponential backoff (2s → 4s → 8s)
 * - Login state verification before every operation
 * - Debug mode with screenshots and network monitoring
 * - Input verification to ensure content integrity
 * - Comprehensive error handling with helpful messages
 */

const CONFIG = {
  TIMEOUT: parseInt(process.env.BEARCLAW_TIMEOUT) || 30000,
  DEBUG: process.env.BEARCLAW_DEBUG === 'true',
  MAX_RETRIES: parseInt(process.env.BEARCLAW_MAX_RETRIES) || 3,
  RETRY_DELAY: parseInt(process.env.BEARCLAW_RETRY_DELAY) || 2000,
  BASE_URL: 'https://bearblog.dev'
};

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Sleep for specified milliseconds
 */
async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry function with exponential backoff
 * The heart of BearClaw's reliability
 */
async function withRetry(fn, operation = 'operation', maxRetries = CONFIG.MAX_RETRIES) {
  let lastError;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      log(`🦞 [Attempt ${attempt}/${maxRetries}] ${operation}...`);
      const result = await fn();
      log(`✅ [Success] ${operation} completed`);
      return result;
    } catch (error) {
      lastError = error;
      log(`❌ [Attempt ${attempt}/${maxRetries}] ${operation} failed: ${error.message}`);
      
      if (attempt < maxRetries) {
        // Exponential backoff: 2s, 4s, 8s
        const delay = CONFIG.RETRY_DELAY * Math.pow(2, attempt - 1);
        log(`⏳ Waiting ${delay}ms before retry...`);
        await sleep(delay);
      }
    }
  }
  
  throw new Error(`${operation} failed after ${maxRetries} attempts: ${lastError.message}`);
}

/**
 * Logging with BearClaw branding
 */
function log(message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [🐻🦞 BearClaw] ${message}`);
}

/**
 * Take screenshot in debug mode
 */
async function debugScreenshot(page, name) {
  if (!CONFIG.DEBUG) return;
  
  try {
    const path = `/tmp/bearclaw-${name}-${Date.now()}.png`;
    await page.screenshot({ path, fullPage: true });
    log(`📸 Screenshot saved: ${path}`);
  } catch (error) {
    log(`⚠️  Failed to save screenshot: ${error.message}`);
  }
}

// ============================================================================
// Bear Blog Specific Functions
// ============================================================================

/**
 * Verify user is logged in to Bear Blog
 * BearClaw's login guard - prevents wasted operations
 */
async function ensureLoggedIn(page) {
  log('🔐 Verifying login state...');
  
  const url = page.url();
  
  // Check if on login page
  if (url.includes('/login') || url.includes('/signin') || url.includes('/accounts/')) {
    throw new Error('NOT_LOGGED_IN: Please log in to Bear Blog in Chrome first');
  }
  
  // Wait for dashboard link or other authenticated element
  try {
    await page.waitForSelector('a[href="/dashboard"], a[href*="/dashboard/"]', {
      timeout: 5000,
      state: 'visible'
    });
    log('✅ Login verified');
  } catch (error) {
    await debugScreenshot(page, 'login-check-failed');
    throw new Error('SESSION_EXPIRED: Cannot find dashboard link. Please log in again.');
  }
}

/**
 * Navigate to new post page with verification
 */
async function navigateToNewPost(page) {
  log('🧭 Navigating to new post page...');
  
  await page.goto(`${CONFIG.BASE_URL}/dashboard/posts/new/`, {
    waitUntil: 'networkidle',  // BearClaw waits for everything to load
    timeout: CONFIG.TIMEOUT
  });
  
  await debugScreenshot(page, 'after-navigation');
  
  // Verify we're on the new post page
  await page.waitForSelector('textarea[name="content"], textarea#id_content', {
    timeout: CONFIG.TIMEOUT,
    state: 'visible'
  });
  
  log('✅ New post page loaded');
}

/**
 * Find element using multiple strategies
 * BearClaw's multi-strategy detection - survives UI changes
 */
async function findElement(page, strategies, elementName) {
  log(`🔍 Looking for element: ${elementName}`);
  
  for (const strategy of strategies) {
    try {
      const element = page.locator(strategy);
      const count = await element.count();
      
      if (count > 0) {
        const isVisible = await element.first().isVisible();
        if (isVisible) {
          log(`✅ Found ${elementName} using: ${strategy}`);
          return element.first();
        }
      }
    } catch (error) {
      // Try next strategy
      continue;
    }
  }
  
  await debugScreenshot(page, `element-not-found-${elementName}`);
  throw new Error(`Element not found: ${elementName}. Tried ${strategies.length} strategies.`);
}

/**
 * Fill input field with verification
 * BearClaw verifies content integrity
 */
async function fillField(page, strategies, value, fieldName) {
  log(`✍️  Filling field: ${fieldName}`);
  
  const element = await findElement(page, strategies, fieldName);
  
  // Clear existing content
  await element.clear();
  await sleep(300);
  
  // Fill new content
  await element.fill(value);
  await sleep(500);
  
  // Verify content was filled correctly
  const actualValue = await element.inputValue();
  if (actualValue !== value) {
    log(`⚠️  Value mismatch for ${fieldName}. Expected length: ${value.length}, Actual: ${actualValue.length}`);
  } else {
    log(`✅ ${fieldName} filled and verified`);
  }
}

/**
 * Create a new Bear Blog post
 * BearClaw's main publishing flow
 */
async function createPost(page, postData) {
  const { title, content, tags, link, makeDiscoverable, isPage } = postData;
  
  log('📝 Starting post creation...');
  log(`📌 Title: ${title}`);
  log(`📏 Content length: ${content.length} characters`);
  
  // Step 1: Ensure logged in
  await ensureLoggedIn(page);
  
  // Step 2: Navigate to new post page
  await navigateToNewPost(page);
  
  // Step 3: Wait for form to be ready
  await page.waitForLoadState('networkidle');
  await sleep(1000);
  
  await debugScreenshot(page, 'form-ready');
  
  // Step 4: Fill title
  await fillField(
    page,
    [
      'input[name="title"]',
      'input#id_title',
      'input[placeholder*="title" i]'
    ],
    title,
    'title'
  );
  
  // Step 5: Build content with frontmatter if needed
  let fullContent = content;
  
  const frontmatterFields = [];
  if (link) frontmatterFields.push(`link: ${link}`);
  if (tags) frontmatterFields.push(`tags: ${tags}`);
  if (isPage !== undefined) frontmatterFields.push(`is_page: ${isPage}`);
  if (makeDiscoverable !== undefined) frontmatterFields.push(`make_discoverable: ${makeDiscoverable}`);
  
  if (frontmatterFields.length > 0) {
    fullContent = `---\n${frontmatterFields.join('\n')}\n---\n\n${content}`;
    log(`📋 Added frontmatter with ${frontmatterFields.length} fields`);
  }
  
  // Step 6: Fill content
  await fillField(
    page,
    [
      'textarea[name="content"]',
      'textarea#id_content',
      'textarea[placeholder*="content" i]'
    ],
    fullContent,
    'content'
  );
  
  await debugScreenshot(page, 'form-filled');
  
  // Step 7: Check "Publish" checkbox if exists
  try {
    const publishCheckbox = await findElement(
      page,
      [
        'input[name="published"]',
        'input#id_published',
        'input[type="checkbox"][id*="publish" i]'
      ],
      'publish checkbox'
    );
    
    const isChecked = await publishCheckbox.isChecked();
    if (!isChecked) {
      await publishCheckbox.check();
      await sleep(300);
      log('✅ Publish checkbox checked');
    }
  } catch (error) {
    log('ℹ️  Publish checkbox not found (may not exist for this blog)');
  }
  
  await debugScreenshot(page, 'before-save');
  
  // Step 8: Click save button
  const saveButton = await findElement(
    page,
    [
      'button:has-text("Save")',
      'input[type="submit"][value="Save"]',
      'button[type="submit"]',
      '.save-button',
      '#save-post',
      'button.btn-primary'
    ],
    'save button'
  );
  
  log('💾 Clicking save button...');
  await saveButton.click();
  
  // Step 9: Wait for save to complete
  log('⏳ Waiting for save operation...');
  await page.waitForLoadState('networkidle', { timeout: CONFIG.TIMEOUT });
  await sleep(2000);
  
  await debugScreenshot(page, 'after-save');
  
  // Step 10: Verify success
  const finalUrl = page.url();
  log(`🔗 Final URL: ${finalUrl}`);
  
  // If we're on a post view page (not the new post form), consider it success
  if (finalUrl.includes('/posts/') && !finalUrl.includes('/new')) {
    log('🎉 Post created successfully!');
    return {
      success: true,
      url: finalUrl,
      message: 'Post published successfully'
    };
  }
  
  // Check for error messages
  const errorSelectors = [
    '.error-message',
    '.alert-error',
    '.errorlist',
    '[class*="error"]'
  ];
  
  for (const selector of errorSelectors) {
    try {
      const errorElement = page.locator(selector);
      if (await errorElement.isVisible()) {
        const errorText = await errorElement.textContent();
        throw new Error(`Save failed: ${errorText}`);
      }
    } catch (error) {
      if (error.message.startsWith('Save failed')) throw error;
      // Otherwise continue checking
    }
  }
  
  // If we're still on the form, something might be wrong
  log('⚠️  Still on form page after save. May indicate failure.');
  return {
    success: false,
    url: finalUrl,
    message: 'Save status unclear. Please verify manually.'
  };
}

/**
 * Update an existing post
 */
async function updatePost(page, postData) {
  const { postUrl, title, content, tags } = postData;
  
  log(`📝 Updating post: ${postUrl}`);
  
  // Navigate to edit page
  const editUrl = postUrl.replace(/\/$/, '') + '/edit/';
  log(`🧭 Navigating to: ${editUrl}`);
  
  await page.goto(editUrl, {
    waitUntil: 'networkidle',
    timeout: CONFIG.TIMEOUT
  });
  
  await ensureLoggedIn(page);
  await page.waitForLoadState('networkidle');
  
  // Update fields that are provided
  if (title) {
    await fillField(
      page,
      ['input[name="title"]', 'input#id_title'],
      title,
      'title'
    );
  }
  
  if (content || tags) {
    const contentArea = await findElement(
      page,
      ['textarea[name="content"]', 'textarea#id_content'],
      'content'
    );
    
    let newContent = content;
    
    // If updating tags, need to modify frontmatter
    if (tags && !content) {
      const currentContent = await contentArea.inputValue();
      // Parse and update frontmatter
      // (Simplified - production code needs proper YAML parsing)
      if (currentContent.startsWith('---')) {
        newContent = currentContent.replace(/tags:.*$/m, `tags: ${tags}`);
      } else {
        newContent = `---\ntags: ${tags}\n---\n\n${currentContent}`;
      }
    }
    
    if (newContent) {
      await contentArea.clear();
      await sleep(300);
      await contentArea.fill(newContent);
      await sleep(500);
    }
  }
  
  // Save
  const saveButton = await findElement(
    page,
    ['button:has-text("Save")', 'button[type="submit"]'],
    'save button'
  );
  
  await saveButton.click();
  await page.waitForLoadState('networkidle', { timeout: CONFIG.TIMEOUT });
  await sleep(2000);
  
  log('✅ Post updated successfully');
  return {
    success: true,
    url: page.url()
  };
}

/**
 * Delete a post
 */
async function deletePost(page, postData) {
  const { postUrl } = postData;
  
  log(`🗑️  Deleting post: ${postUrl}`);
  
  // Navigate to edit page
  const editUrl = postUrl.replace(/\/$/, '') + '/edit/';
  await page.goto(editUrl, {
    waitUntil: 'networkidle',
    timeout: CONFIG.TIMEOUT
  });
  
  await ensureLoggedIn(page);
  
  // Find delete button
  const deleteButton = await findElement(
    page,
    [
      'button:has-text("Delete")',
      'a:has-text("Delete post")',
      '.delete-button',
      'input[value="Delete"]'
    ],
    'delete button'
  );
  
  await deleteButton.click();
  
  // Confirm deletion if there's a confirmation dialog
  try {
    const confirmButton = await findElement(
      page,
      [
        'button:has-text("Confirm")',
        'button:has-text("Yes")',
        'button:has-text("Delete")',
        '.confirm-delete'
      ],
      'confirm button'
    );
    await confirmButton.click();
  } catch (error) {
    log('ℹ️  No confirmation dialog found');
  }
  
  await page.waitForLoadState('networkidle');
  await sleep(1000);
  
  log('✅ Post deleted successfully');
  return {
    success: true,
    message: 'Post deleted'
  };
}

// ============================================================================
// Network Monitoring (Debug Mode)
// ============================================================================

function setupNetworkMonitoring(page) {
  if (!CONFIG.DEBUG) return;
  
  const requests = [];
  
  page.on('request', request => {
    if (request.url().includes(CONFIG.BASE_URL)) {
      log(`→ ${request.method()} ${request.url()}`);
      requests.push({
        method: request.method(),
        url: request.url(),
        timestamp: Date.now()
      });
    }
  });
  
  page.on('response', async response => {
    if (response.url().includes(CONFIG.BASE_URL)) {
      log(`← ${response.status()} ${response.url()}`);
      
      if (response.status() >= 400) {
        try {
          const body = await response.text();
          log(`❌ Error response body: ${body.substring(0, 200)}`);
        } catch (error) {
          log('⚠️  Could not read error response body');
        }
      }
    }
  });
  
  return requests;
}

// ============================================================================
// Main Entry Point
// ============================================================================

async function main(page, action, data) {
  try {
    log('═══════════════════════════════════════════════');
    log('🐻🦞 BearClaw - Reliable Bear Blog Publisher');
    log('═══════════════════════════════════════════════');
    log(`Action: ${action}`);
    log(`Debug mode: ${CONFIG.DEBUG}`);
    log(`Timeout: ${CONFIG.TIMEOUT}ms`);
    log(`Max retries: ${CONFIG.MAX_RETRIES}`);
    log('═══════════════════════════════════════════════');
    
    setupNetworkMonitoring(page);
    
    let result;
    
    switch (action) {
      case 'create_post':
        result = await withRetry(
          () => createPost(page, data),
          'Create post'
        );
        break;
        
      case 'update_post':
        result = await withRetry(
          () => updatePost(page, data),
          'Update post'
        );
        break;
        
      case 'delete_post':
        result = await withRetry(
          () => deletePost(page, data),
          'Delete post'
        );
        break;
        
      default:
        throw new Error(`Unknown action: ${action}`);
    }
    
    log('═══════════════════════════════════════════════');
    log('✅ Operation completed successfully');
    log('═══════════════════════════════════════════════');
    return result;
    
  } catch (error) {
    log('═══════════════════════════════════════════════');
    log(`❌ Operation failed: ${error.message}`);
    log('═══════════════════════════════════════════════');
    await debugScreenshot(page, 'final-error');
    
    // Provide helpful error messages
    if (error.message.includes('NOT_LOGGED_IN')) {
      throw new Error(
        '❌ You are not logged in to Bear Blog.\n\n' +
        '📋 Steps to fix:\n' +
        '1. Open Chrome\n' +
        '2. Go to https://bearblog.dev\n' +
        '3. Log in to your account\n' +
        '4. Try again\n\n' +
        '💡 Tip: Keep Bear Blog tab open to maintain session'
      );
    }
    
    if (error.message.includes('SESSION_EXPIRED')) {
      throw new Error(
        '❌ Your Bear Blog session has expired.\n\n' +
        '📋 Steps to fix:\n' +
        '1. Open https://bearblog.dev in Chrome\n' +
        '2. Refresh the page\n' +
        '3. Log in if prompted\n' +
        '4. Try again'
      );
    }
    
    throw error;
  }
}

// Export for OpenClaw
module.exports = { main, CONFIG };
