const pageId = document.body.id;
let activeCategory = 'All';
let activeSearch = '';
let currentRecipeId = null;

function getCreatedAtMillis(data = {}) {
  return data.createdAt?.toMillis?.() || 0;
}

function parseCategoryTags(category = '') {
  return category.split(/[,\n]+/).map(item => item.trim()).filter(Boolean);
}

function normalizeIdentity(value) {
  return safeText(value).toLowerCase();
}

function recipeBelongsToUser(data, user) {
  const userId = safeText(user?.uid);
  const userEmail = normalizeIdentity(user?.email);
  const userName = normalizeIdentity(user?.displayName);
  const recipeAuthorId = safeText(data.authorId || data.userId || data.createdBy || data.ownerId);
  const recipeAuthorEmail = normalizeIdentity(data.authorEmail);
  const recipeAuthorName = normalizeIdentity(data.authorName || data.author);

  if (userId && recipeAuthorId && recipeAuthorId === userId) {
    return true;
  }

  if (userEmail && recipeAuthorEmail && recipeAuthorEmail === userEmail) {
    return true;
  }

  if (userName && recipeAuthorName && recipeAuthorName === userName) {
    return true;
  }

  return false;
}

async function backfillRecipeOwnership(doc, user) {
  const data = doc.data();
  if (data.authorId) return;
  if (!recipeBelongsToUser(data, user)) return;

  try {
    await recipesCollection.doc(doc.id).update({
      authorId: user.uid,
      authorEmail: user.email || '',
      authorName: user.displayName || data.authorName || data.author || 'Chef'
    });
  } catch (error) {
    console.warn(`Unable to backfill recipe owner for ${doc.id}`, error);
  }
}

async function getOwnedRecipes(user) {
  const ownSnapshot = await recipesCollection.where('authorId', '==', user.uid).get();
  return ownSnapshot.docs.sort((left, right) => getCreatedAtMillis(right.data()) - getCreatedAtMillis(left.data()));
}

async function getSavedRecipes(user) {
  const savedSnapshot = await recipesCollection.where('savedBy', 'array-contains', user.uid).get();
  return savedSnapshot.docs.sort((left, right) => getCreatedAtMillis(right.data()) - getCreatedAtMillis(left.data()));
}

function updateHomeState() {
  const body = document.body;
  const homeEyebrow = document.getElementById('homeEyebrow');
  const homeTitle = document.getElementById('homeTitle');
  const homeSubtitle = document.getElementById('homeSubtitle');
  const resultsEyebrow = document.getElementById('resultsEyebrow');
  const resultsTitle = document.getElementById('resultsTitle');
  const searchMode = Boolean(activeSearch);

  body.classList.toggle('search-active', searchMode);

  if (searchMode) {
    if (homeEyebrow) homeEyebrow.textContent = 'Search mode';
    if (homeTitle) homeTitle.textContent = `Results for "${activeSearch}"`;
    if (homeSubtitle) homeSubtitle.textContent = 'Showing matching recipes from the community.';
    if (resultsEyebrow) resultsEyebrow.textContent = 'Search results';
    if (resultsTitle) resultsTitle.textContent = `Recipes matching "${activeSearch}"`;
    return;
  }

  if (homeEyebrow) homeEyebrow.textContent = 'Fresh picks';
  if (homeTitle) homeTitle.textContent = 'Discover real recipes shared by the community';
  if (homeSubtitle) homeSubtitle.textContent = 'Search by title, ingredients, or category and browse a cleaner, more modern feed.';
  if (resultsEyebrow) resultsEyebrow.textContent = activeCategory === 'All' ? 'Community recipes' : `${activeCategory} recipes`;
  if (resultsTitle) resultsTitle.textContent = activeCategory === 'All'
    ? 'Trending dishes made by real cooks'
    : `Browse ${activeCategory.toLowerCase()} recipes`;
}

function createRecipeCard(doc, user) {
  const data = doc.data();
  const card = document.createElement('article');
  card.className = 'recipe-card';
  const liked = user ? Array.isArray(data.likedBy) && data.likedBy.includes(user.uid) : false;
  const saved = user ? Array.isArray(data.savedBy) && data.savedBy.includes(user.uid) : false;
  const authorLabel = data.authorName || 'Chef';
  const categoryLabel = parseCategoryTags(data.category)[0] || data.category || 'Recipe';
  const likeCount = data.likes || 0;

  card.innerHTML = `
    <div class="card-content">
      <h3 class="card-title">${data.title}</h3>
      <span class="card-author">By ${authorLabel}</span>
      <div class="card-meta">
        <span>${categoryLabel}</span>
        <span>${data.cookingTime || 'N/A'}</span>
        <span>${likeCount} likes</span>
      </div>
      <div class="card-actions">
        <div class="card-actions-group">
          <button class="button ghost action-like" data-id="${doc.id}" aria-label="Like recipe">${liked ? 'Liked' : 'Like'}</button>
          <button class="button ghost action-save" data-id="${doc.id}" aria-label="${saved ? 'Unsave recipe' : 'Save recipe'}">${saved ? 'Unsave' : 'Save'}</button>
        </div>
        <a href="recipe.html?id=${doc.id}" class="button ghost">View</a>
      </div>
    </div>
  `;

  const likeButton = card.querySelector('.action-like');
  const saveButton = card.querySelector('.action-save');
  if (user) {
    likeButton.addEventListener('click', () => toggleLike(doc.id, user, likeButton));
    saveButton.addEventListener('click', () => toggleSave(doc.id, user, saveButton));
  } else {
    likeButton.addEventListener('click', () => window.location.href = 'login.html');
    saveButton.addEventListener('click', () => window.location.href = 'login.html');
  }

  return card;
}

function filterRecipe(doc) {
  const data = doc.data();
  const searchTerm = activeSearch.toLowerCase();
  const categoryTags = parseCategoryTags(data.category).map(cat => cat.toLowerCase());
  const categoryMatch = activeCategory === 'All' || categoryTags.includes(activeCategory.toLowerCase());
  const text = `${data.title} ${data.category} ${data.ingredients}`.toLowerCase();
  const searchMatch = searchTerm ? text.includes(searchTerm) : true;
  return categoryMatch && searchMatch;
}

async function loadHomeRecipes(user) {
  const recipeGrid = document.getElementById('recipeGrid');
  if (!recipeGrid) return;
  updateHomeState();
  recipeGrid.innerHTML = '<p class="loading">Loading recipes...</p>';
  try {
    const snapshot = await recipesCollection.orderBy('likes', 'desc').limit(36).get();
    const filtered = snapshot.docs.filter(filterRecipe);
    recipeGrid.innerHTML = '';
    if (!filtered.length) {
      recipeGrid.innerHTML = `<p class="empty-state">${activeSearch || activeCategory !== 'All' ? 'No recipes match your search yet.' : 'No recipes yet. Publish the first one to get things started.'}</p>`;
      return;
    }
    filtered.forEach(doc => recipeGrid.appendChild(createRecipeCard(doc, user)));
  } catch (error) {
    recipeGrid.innerHTML = '<p class="empty-state">Unable to load recipes.</p>';
    showToast(error.message, 'error');
  }
}

async function loadDashboard(user) {
  if (!user) return;
  const userRecipesGrid = document.getElementById('userRecipesGrid');
  const savedRecipesGrid = document.getElementById('savedRecipesGrid');
  const recipeCount = document.getElementById('recipeCount');
  const savedCount = document.getElementById('savedCount');
  const likesReceived = document.getElementById('likesReceived');

  userRecipesGrid.innerHTML = '<p class="loading">Loading your recipes...</p>';
  savedRecipesGrid.innerHTML = '<p class="loading">Loading saved recipes...</p>';

  try {
    const [ownDocs, savedDocs] = await Promise.all([
      getOwnedRecipes(user),
      getSavedRecipes(user)
    ]);

    let totalLikes = 0;
    ownDocs.forEach(doc => totalLikes += doc.data().likes || 0);

    recipeCount.textContent = ownDocs.length;
    savedCount.textContent = savedDocs.length;
    likesReceived.textContent = totalLikes;

    userRecipesGrid.innerHTML = ownDocs.length ? '' : '<p class="empty-state">You have not uploaded any recipes yet.</p>';
    savedRecipesGrid.innerHTML = savedDocs.length ? '' : '<p class="empty-state">No saved recipes yet.</p>';

    ownDocs.forEach(doc => userRecipesGrid.appendChild(createRecipeCard(doc, user)));
    savedDocs.forEach(doc => savedRecipesGrid.appendChild(createRecipeCard(doc, user)));
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function toggleLike(recipeId, user, button) {
  const recipeRef = recipesCollection.doc(recipeId);
  const doc = await recipeRef.get();
  if (!doc.exists) return;
  const data = doc.data();
  const liked = Array.isArray(data.likedBy) && data.likedBy.includes(user.uid);
  const update = liked
    ? { likedBy: firebase.firestore.FieldValue.arrayRemove(user.uid), likes: firebase.firestore.FieldValue.increment(-1) }
    : { likedBy: firebase.firestore.FieldValue.arrayUnion(user.uid), likes: firebase.firestore.FieldValue.increment(1) };
  button.disabled = true;
  try {
    await recipeRef.update(update);
    button.textContent = liked ? 'Like' : 'Liked';
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    button.disabled = false;
  }
}

async function toggleSave(recipeId, user, button) {
  const recipeRef = recipesCollection.doc(recipeId);
  const doc = await recipeRef.get();
  if (!doc.exists) return;
  const data = doc.data();
  const saved = Array.isArray(data.savedBy) && data.savedBy.includes(user.uid);
  const update = saved
    ? { savedBy: firebase.firestore.FieldValue.arrayRemove(user.uid), saves: firebase.firestore.FieldValue.increment(-1) }
    : { savedBy: firebase.firestore.FieldValue.arrayUnion(user.uid), saves: firebase.firestore.FieldValue.increment(1) };
  button.disabled = true;
  try {
    await recipeRef.update(update);
    button.textContent = saved ? 'Save' : 'Unsave';
    button.setAttribute('aria-label', saved ? 'Save recipe' : 'Unsave recipe');
    if (pageId === 'page-dashboard') {
      await loadDashboard(user);
    }
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    button.disabled = false;
  }
}

async function handleUpload(event) {
  event.preventDefault();
  const title = safeText(document.getElementById('recipeTitle').value);
  const category = safeText(document.getElementById('recipeCategory').value);
  const cookingTime = safeText(document.getElementById('recipeTime').value);
  const ingredients = safeText(document.getElementById('recipeIngredients').value);
  const instructions = safeText(document.getElementById('recipeInstructions').value);
  const user = auth.currentUser;

  if (!user) {
    showToast('You must be signed in to upload recipes.', 'error');
    return;
  }
  if (!title || !category || !ingredients || !instructions || !cookingTime) {
    showToast('All fields are required.', 'error');
    return;
  }
  if (!user.emailVerified) {
    showToast('Verify your email before publishing.', 'error');
    return;
  }

  try {
    const recipeData = {
      title,
      category,
      cookingTime,
      ingredients,
      instructions,
      authorEmail: user.email || '',
      authorName: user.displayName || 'Chef',
      authorId: user.uid,
      likes: 0,
      saves: 0,
      likedBy: [],
      savedBy: [],
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    await recipesCollection.add(recipeData);
    showToast('Recipe published successfully!');
    setTimeout(() => window.location.href = 'dashboard.html', 2000);
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function setupRecipeForm() {
  const form = document.getElementById('recipeForm');
  if (!form) return;
  form.addEventListener('submit', handleUpload);
}

async function loadRecipeDetail() {
  const detailContainer = document.getElementById('recipeDetail');
  if (!detailContainer) return;
  const params = new URLSearchParams(window.location.search);
  currentRecipeId = params.get('id');
  if (!currentRecipeId) {
    detailContainer.innerHTML = '<p class="empty-state">Recipe details not found.</p>';
    return;
  }

  try {
    const doc = await recipesCollection.doc(currentRecipeId).get();
    if (!doc.exists) {
      detailContainer.innerHTML = '<p class="empty-state">Recipe not found.</p>';
      return;
    }

    const data = doc.data();
    const ingredientsList = data.ingredients.split(/[,\n]+/).map(item => item.trim()).filter(Boolean);
    const instructionsList = data.instructions.split(/\n+/).map(item => item.trim()).filter(Boolean);
    const badges = parseCategoryTags(data.category).map(tag => `<span>${tag}</span>`).join('');

    detailContainer.innerHTML = `
      <div class="detail-banner">
        <div class="detail-copy">
          <div>
            <span class="eyebrow">${data.category}</span>
            <h1>${data.title}</h1>
            <p>${data.ingredients.split(/[,\n]+/).slice(0, 2).join(', ')}</p>
          </div>
          <div class="meta-list">
            <div class="meta-pill">Time: ${data.cookingTime}</div>
            <div class="meta-pill">Likes: ${data.likes || 0}</div>
            <div class="meta-pill">By ${data.authorName || data.author || 'Chef'}</div>
          </div>
          <div class="badges">${badges}</div>
        </div>
      </div>
      <div class="detail-section">
        <h3>Ingredients</h3>
        <ul>${ingredientsList.map(item => `<li>${item}</li>`).join('')}</ul>
      </div>
      <div class="detail-section">
        <h3>Cooking instructions</h3>
        <ol>${instructionsList.map(item => `<li>${item}</li>`).join('')}</ol>
      </div>
    `;
    await loadCommentsForRecipe(currentRecipeId);
  } catch (error) {
    detailContainer.innerHTML = '<p class="empty-state">Unable to load recipe.</p>';
    showToast(error.message, 'error');
  }
}

function renderCommentForm(user) {
  const wrapper = document.getElementById('commentFormWrapper');
  if (!wrapper) return;
  if (!user) {
    wrapper.innerHTML = '<p class="empty-state">Sign in to leave a comment on this recipe.</p>';
    return;
  }
  wrapper.innerHTML = `
    <form id="commentForm" class="auth-form">
      <textarea id="commentText" placeholder="Share your feedback..." rows="4" required></textarea>
      <button type="submit" class="button solid">Post comment</button>
    </form>
  `;
  const commentForm = document.getElementById('commentForm');
  commentForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = safeText(document.getElementById('commentText').value);
    if (!text) {
      showToast('Write a comment first.', 'error');
      return;
    }
    try {
      await recipesCollection.doc(currentRecipeId).collection('comments').add({
        text,
        userName: user.displayName || 'Chef',
        userId: user.uid,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      commentForm.reset();
      showToast('Comment posted.');
      await loadCommentsForRecipe(currentRecipeId);
    } catch (error) {
      showToast(error.message, 'error');
    }
  });
}

async function loadCommentsForRecipe(recipeId) {
  const commentsList = document.getElementById('commentsList');
  if (!commentsList) return;
  commentsList.innerHTML = '<p class="loading">Loading comments...</p>';
  try {
    const snapshot = await recipesCollection.doc(recipeId).collection('comments').orderBy('createdAt', 'desc').limit(12).get();
    if (snapshot.empty) {
      commentsList.innerHTML = '<p class="empty-state">No comments yet. Be the first to share a tip.</p>';
      return;
    }
    commentsList.innerHTML = snapshot.docs.map(doc => {
      const data = doc.data();
      const time = data.createdAt ? new Date(data.createdAt.toDate()).toLocaleString() : 'Just now';
      return `
        <div class="comment-list-item">
          <strong>${data.userName}</strong>
          <span>${time}</span>
          <p>${data.text}</p>
        </div>
      `;
    }).join('');
  } catch (error) {
    commentsList.innerHTML = '<p class="empty-state">Unable to load comments.</p>';
  }
}

function initHomePage(user) {
  loadHomeRecipes(user);
  const searchInput = document.getElementById('searchInput');
  const categoryRow = document.getElementById('categoryRow');

  const runSearch = (value) => {
    activeSearch = value.trim();
    loadHomeRecipes(user);
  };

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      runSearch(searchInput.value);
    });
    searchInput.addEventListener('search', () => {
      runSearch(searchInput.value);
    });
  }

  if (categoryRow) {
    categoryRow.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      activeCategory = button.dataset.category || 'All';
      categoryRow.querySelectorAll('button').forEach(chip => chip.classList.remove('active'));
      button.classList.add('active');
      loadHomeRecipes(user);
    });

    const firstChip = categoryRow.querySelector('button');
    if (firstChip) firstChip.classList.add('active');
  }
}

function initUploadPage() {
  setupRecipeForm();
}

function initRecipePage(user) {
  loadRecipeDetail();
  if (currentRecipeId) renderCommentForm(user);
}

window.loadDashboard = loadDashboard;

document.addEventListener('DOMContentLoaded', () => {
  auth.onAuthStateChanged((user) => {
    if (pageId === 'page-home') initHomePage(user);
    if (pageId === 'page-upload') initUploadPage();
    if (pageId === 'page-recipe') initRecipePage(user);
  });
});
