const API_URL = 'http://localhost:5000/api';
let currentUser = null;
let currentToken = null;

// ===== TOAST =====
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = 'toast show ' + type;
    clearTimeout(toast.timeout);
    toast.timeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ===== NAVIGATION =====
function toggleMenu() {
    const links = document.getElementById('navLinks');
    links.style.display = links.style.display === 'flex' ? 'none' : 'flex';
}

function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
}

function showFeed() {
    showSection('feedSection');
    loadFeed();
}

function showProfile() {
    if (!currentUser) {
        showToast('⚠️ Please login first!', 'error');
        showLogin();
        return;
    }
    showSection('profileSection');
    loadProfile();
}

function showRegister() {
    showSection('registerSection');
}

function showLogin() {
    showSection('loginSection');
}

// ===== AUTH =====
async function registerUser(event) {
    event.preventDefault();
    const username = document.getElementById('regUsername').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;

    try {
        const response = await fetch(`${API_URL}/users/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });
        const data = await response.json();
        
        if (response.ok) {
            currentUser = data.user;
            currentToken = data.token;
            localStorage.setItem('user', JSON.stringify(data.user));
            localStorage.setItem('token', data.token);
            updateUI();
            showToast('✅ Registration successful!', 'success');
            document.getElementById('registerForm').reset();
            showFeed();
        } else {
            showToast('❌ ' + data.message, 'error');
        }
    } catch (error) {
        showToast('❌ Network error', 'error');
    }
}

async function loginUser(event) {
    event.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${API_URL}/users/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await response.json();
        
        if (response.ok) {
            currentUser = data.user;
            currentToken = data.token;
            localStorage.setItem('user', JSON.stringify(data.user));
            localStorage.setItem('token', data.token);
            updateUI();
            showToast('✅ Welcome back, ' + data.user.username + '!', 'success');
            document.getElementById('loginForm').reset();
            showFeed();
        } else {
            showToast('❌ ' + data.message, 'error');
        }
    } catch (error) {
        showToast('❌ Network error', 'error');
    }
}

function logoutUser() {
    currentUser = null;
    currentToken = null;
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    updateUI();
    showToast('👋 Logged out successfully', 'success');
    showRegister();
}

function updateUI() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (currentUser) {
        logoutBtn.style.display = 'inline';
        document.querySelector('.nav-links a[onclick="showRegister()"]').textContent = '👤 ' + currentUser.username;
    } else {
        logoutBtn.style.display = 'none';
        document.querySelector('.nav-links a[onclick="showRegister()"]').innerHTML = '<i class="fas fa-user-plus"></i> Register';
    }
}

// ===== POSTS =====
async function createPost(event) {
    event.preventDefault();
    if (!currentUser) {
        showToast('⚠️ Please login first!', 'error');
        showLogin();
        return;
    }

    const content = document.getElementById('postContent').value;
    const imageInput = document.getElementById('postImageInput');
    let imageUrl = '';

    if (imageInput.files.length > 0) {
        const formData = new FormData();
        formData.append('image', imageInput.files[0]);
        
        try {
            const uploadRes = await fetch(`${API_URL}/upload`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${currentToken}` },
                body: formData
            });
            const uploadData = await uploadRes.json();
            if (uploadData.success) {
                imageUrl = uploadData.imageUrl;
            }
        } catch (error) {
            showToast('❌ Image upload failed', 'error');
        }
    }

    try {
        const response = await fetch(`${API_URL}/posts`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ 
                userId: currentUser.id, 
                content, 
                image: imageUrl 
            })
        });
        const data = await response.json();
        
        if (response.ok) {
            showToast('✅ Post created!', 'success');
            document.getElementById('postForm').reset();
            document.getElementById('imagePreview').style.display = 'none';
            loadFeed();
            showFeed();
        } else {
            showToast('❌ ' + data.message, 'error');
        }
    } catch (error) {
        showToast('❌ Network error', 'error');
    }
}

async function loadFeed() {
    const container = document.getElementById('postsContainer');
    container.innerHTML = '<div class="loading">Loading posts</div>';

    try {
        const response = await fetch(`${API_URL}/posts`);
        const data = await response.json();
        
        if (data.success && data.posts.length > 0) {
            container.innerHTML = data.posts.map(post => {
                const isLiked = post.likes?.includes(currentUser?.id);
                const isOwner = post.userId?._id === currentUser?.id;
                
                return `
                <div class="post" id="post-${post._id}">
                    <div class="post-header">
                        <div class="post-avatar">
                            ${post.userId?.profilePic ? 
                                `<img src="${post.userId.profilePic}" style="width:100%;height:100%;border-radius:50%;">` :
                                (post.userId?.username || 'U')[0].toUpperCase()
                            }
                        </div>
                        <div class="post-user">
                            <h3>${post.userId?.username || 'Unknown User'}</h3>
                            <span>${new Date(post.createdAt).toLocaleString()}</span>
                        </div>
                        ${isOwner ? `
                            <div class="post-actions-right">
                                <button onclick="editPost('${post._id}')" class="btn-edit" title="Edit Post">
                                    <i class="fas fa-pen"></i>
                                </button>
                                <button onclick="deletePost('${post._id}')" class="btn-delete" title="Delete Post">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        ` : ''}
                    </div>
                    <div class="post-content">${post.content}</div>
                    ${post.image ? `<img src="${post.image}" class="post-image" alt="Post image">` : ''}
                    <div class="post-stats">
                        <span>❤️ ${post.likes?.length || 0} likes</span>
                        <span>💬 ${post.commentsCount || 0} comments</span>
                    </div>
                    <div class="post-actions">
                        <button onclick="toggleLike('${post._id}')" class="${isLiked ? 'liked' : ''}">
                            <i class="fas fa-heart"></i> ${isLiked ? 'Unlike' : 'Like'}
                        </button>
                        <button onclick="toggleComments('${post._id}')">
                            <i class="fas fa-comment"></i> Comment
                        </button>
                        ${!isOwner ? `
                            <button onclick="followUser('${post.userId?._id}')">
                                <i class="fas fa-user-plus"></i> Follow
                            </button>
                        ` : ''}
                    </div>
                    <div class="comments-section" id="comments-${post._id}" style="display:none;">
                        <div id="commentsList-${post._id}"></div>
                        <div class="comment-input">
                            <input type="text" id="commentText-${post._id}" placeholder="Write a comment...">
                            <button onclick="addComment('${post._id}')">Post</button>
                        </div>
                    </div>
                </div>
            `;
            }).join('');
        } else {
            container.innerHTML = `
                <div class="card" style="text-align:center; padding:40px;">
                    <i class="fas fa-newspaper" style="font-size:48px; color:var(--primary);"></i>
                    <h3 style="margin:12px 0;">No posts yet</h3>
                    <p style="color:#65676b;">Be the first to create a post!</p>
                </div>
            `;
        }
    } catch (error) {
        container.innerHTML = '<div class="card" style="text-align:center; color:red;">❌ Failed to load posts</div>';
        console.error(error);
    }
}

// ===== LIKES =====
async function toggleLike(postId) {
    if (!currentUser) {
        showToast('⚠️ Please login first!', 'error');
        showLogin();
        return;
    }

    try {
        const response = await fetch(`${API_URL}/posts/like/${postId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ userId: currentUser.id })
        });
        if (response.ok) {
            loadFeed();
        } else {
            const data = await response.json();
            showToast('❌ ' + data.message, 'error');
        }
    } catch (error) {
        showToast('❌ Network error', 'error');
    }
}

// ===== COMMENTS =====
function toggleComments(postId) {
    const section = document.getElementById(`comments-${postId}`);
    if (section.style.display === 'none') {
        section.style.display = 'block';
        loadComments(postId);
    } else {
        section.style.display = 'none';
    }
}

async function loadComments(postId) {
    const list = document.getElementById(`commentsList-${postId}`);
    list.innerHTML = '<div class="loading">Loading comments...</div>';

    try {
        const response = await fetch(`${API_URL}/posts/comments/${postId}`);
        const data = await response.json();
        
        if (data.success && data.comments.length > 0) {
            list.innerHTML = data.comments.map(comment => `
                <div class="comment">
                    <div class="comment-avatar">
                        ${comment.userId?.profilePic ? 
                            `<img src="${comment.userId.profilePic}" style="width:100%;height:100%;border-radius:50%;">` :
                            (comment.userId?.username || 'U')[0].toUpperCase()
                        }
                    </div>
                    <div class="comment-content">
                        <strong>${comment.userId?.username || 'Unknown'}</strong>
                        <p>${comment.text}</p>
                    </div>
                </div>
            `).join('');
        } else {
            list.innerHTML = '<p style="color:#65676b; font-size:14px;">No comments yet.</p>';
        }
    } catch (error) {
        list.innerHTML = '<p style="color:red;">Failed to load comments</p>';
    }
}

async function addComment(postId) {
    if (!currentUser) {
        showToast('⚠️ Please login first!', 'error');
        showLogin();
        return;
    }

    const input = document.getElementById(`commentText-${postId}`);
    const text = input.value.trim();
    if (!text) {
        showToast('⚠️ Please write a comment', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/posts/comment/${postId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ userId: currentUser.id, text })
        });
        if (response.ok) {
            input.value = '';
            loadComments(postId);
            loadFeed();
            showToast('✅ Comment added!', 'success');
        } else {
            const data = await response.json();
            showToast('❌ ' + data.message, 'error');
        }
    } catch (error) {
        showToast('❌ Network error', 'error');
    }
}

// ===== FOLLOW =====
async function followUser(userId) {
    if (!currentUser) {
        showToast('⚠️ Please login first!', 'error');
        showLogin();
        return;
    }

    if (userId === currentUser.id) {
        showToast('⚠️ You cannot follow yourself!', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/users/follow/${userId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ userId: currentUser.id })
        });
        const data = await response.json();
        
        if (response.ok) {
            showToast('✅ ' + data.message, 'success');
            loadFeed();
        } else {
            showToast('❌ ' + data.message, 'error');
        }
    } catch (error) {
        showToast('❌ Network error', 'error');
    }
}

// ===== PROFILE =====
async function loadProfile() {
    if (!currentUser) {
        document.getElementById('profileContainer').innerHTML = `
            <div class="card" style="text-align:center; padding:30px;">
                <i class="fas fa-user" style="font-size:48px; color:var(--primary);"></i>
                <h3 style="margin:12px 0;">Not logged in</h3>
                <p style="color:#65676b;">Please login to view profile</p>
                <button onclick="showLogin()" class="btn-primary" style="margin-top:12px;">Login</button>
            </div>
        `;
        return;
    }

    try {
        const response = await fetch(`${API_URL}/users/${currentUser.id}`);
        const data = await response.json();
        
        if (data.success) {
            const user = data.user;
            document.getElementById('profilePicDisplay').src = user.profilePic || 'https://ui-avatars.com/api/?name=User';
            document.getElementById('profileUsername').textContent = user.username;
            document.getElementById('profileEmail').textContent = user.email;
            document.getElementById('profileBio').textContent = user.bio || 'No bio yet';
            document.getElementById('profileFollowers').textContent = user.followers?.length || 0;
            document.getElementById('profileFollowing').textContent = user.following?.length || 0;
        }
    } catch (error) {
        console.error(error);
    }
}

// ===== EDIT/DELETE POST =====
async function editPost(postId) {
    const newContent = prompt('Edit your post:', document.querySelector(`#post-${postId} .post-content`).textContent);
    if (newContent === null) return;

    try {
        const response = await fetch(`${API_URL}/posts/${postId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ 
                userId: currentUser.id, 
                content: newContent 
            })
        });
        if (response.ok) {
            showToast('✅ Post updated!', 'success');
            loadFeed();
        } else {
            const data = await response.json();
            showToast('❌ ' + data.message, 'error');
        }
    } catch (error) {
        showToast('❌ Network error', 'error');
    }
}

async function deletePost(postId) {
    if (!confirm('Are you sure you want to delete this post?')) return;

    try {
        const response = await fetch(`${API_URL}/posts/${postId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ userId: currentUser.id })
        });
        if (response.ok) {
            showToast('✅ Post deleted!', 'success');
            loadFeed();
        } else {
            const data = await response.json();
            showToast('❌ ' + data.message, 'error');
        }
    } catch (error) {
        showToast('❌ Network error', 'error');
    }
}

// ===== IMAGE UPLOAD PREVIEW =====
document.getElementById('postImageInput')?.addEventListener('change', function(e) {
    const preview = document.getElementById('imagePreview');
    if (this.files && this.files[0]) {
        const reader = new FileReader();
        reader.onload = function(event) {
            preview.innerHTML = `<img src="${event.target.result}" style="max-width:100%;max-height:200px;border-radius:8px;">`;
            preview.style.display = 'block';
        };
        reader.readAsDataURL(this.files[0]);
    } else {
        preview.style.display = 'none';
    }
});

document.getElementById('profilePicInput')?.addEventListener('change', async function(e) {
    if (!this.files || !this.files[0]) return;
    
    const formData = new FormData();
    formData.append('image', this.files[0]);
    
    try {
        const response = await fetch(`${API_URL}/upload`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${currentToken}` },
            body: formData
        });
        const data = await response.json();
        if (data.success) {
            await fetch(`${API_URL}/users/profile/${currentUser.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${currentToken}`
                },
                body: JSON.stringify({ profilePic: data.imageUrl })
            });
            currentUser.profilePic = data.imageUrl;
            localStorage.setItem('user', JSON.stringify(currentUser));
            loadProfile();
            showToast('✅ Profile picture updated!', 'success');
        }
    } catch (error) {
        showToast('❌ Upload failed', 'error');
    }
});

// ===== EDIT PROFILE =====
function editProfile() {
    const newUsername = prompt('New username:', currentUser.username);
    const newBio = prompt('New bio:', currentUser.bio || '');
    
    if (newUsername === null && newBio === null) return;
    
    const updates = {};
    if (newUsername) updates.username = newUsername;
    if (newBio !== null) updates.bio = newBio;
    
    fetch(`${API_URL}/users/profile/${currentUser.id}`,
         {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${currentToken}`
        },
        body: JSON.stringify(updates)
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            currentUser = data.user;
            localStorage.setItem('user', JSON.stringify(currentUser));
            loadProfile();
            updateUI();
            showToast('✅ Profile updated!', 'success');
        }
    })
    .catch(() => showToast('❌ Update failed', 'error'));
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
    const savedUser = localStorage.getItem('user');
    const savedToken = localStorage.getItem('token');
    if (savedUser && savedToken) {
        currentUser = JSON.parse(savedUser);
        currentToken = savedToken;
        updateUI();
        showFeed();
    }
});

// ===== ADD POST BUTTON =====

document.getElementById("addPostBtn")?.addEventListener("click", function (e) {

    e.preventDefault();

    document.getElementById("postContent").value =
        document.getElementById("postText").value;

    const file1 = document.getElementById("postImage");
    const file2 = document.getElementById("postImageInput");

    if (file1.files.length > 0) {

        const dt = new DataTransfer();
        dt.items.add(file1.files[0]);
        file2.files = dt.files;
    }

    document.getElementById("postForm").requestSubmit();

});