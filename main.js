document.addEventListener('DOMContentLoaded', () => {
    // --- SECURITY CHECK ---
    if (sessionStorage.getItem('isLoggedIn') !== 'true') {
        window.location.href = '/'; // Redirect to login if not authenticated
        return;
    }

    // --- CONFIGURATION & STATE ---
    const API_BASE_URL = `${window.location.protocol}//${window.location.host}`;
    let moodLog = [];
    let wellBeingKit = {};
    const headerTitle = document.getElementById('header-title');
    const mainContent = document.getElementById('main-content');
    const navButtons = document.querySelectorAll('.nav-button');
    const moodLogModal = document.getElementById('mood-log-modal');

    // --- TEMPLATES (HTML literals for dynamic content) ---
    const templates = {
        home: () => `
            <div class="animate-fade-in space-y-6">
                <div>
                    <h2 id="dashboard-greeting" class="text-3xl font-bold text-gray-800">Welcome...</h2>
                    <p class="text-slate-500">Let's take a moment for your well-being.</p>
                </div>
                <div class="p-4 bg-emerald-50 border-l-4 border-emerald-500 rounded-r-lg">
                    <h3 class="font-semibold text-emerald-800">Your Wellness Insight</h3>
                    <p id="dashboard-insight" class="text-sm text-emerald-700">Analyzing your recent activity...</p>
                </div>
                <button id="quick-log-mood-btn" class="w-full btn-primary flex items-center justify-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    <span>Log Today's Mood</span>
                </button>
                <div>
                    <h3 class="text-xl font-bold text-gray-800 mb-4">Discover for You</h3>
                    <div id="discover-cards" class="space-y-3">
                        <p class="text-sm text-slate-400">Finding recommendations...</p>
                    </div>
                </div>
            </div>`,
        kit: (kitData) => `
            <div class="animate-fade-in space-y-4">
                <div class="p-4 bg-white rounded-lg shadow-sm border">
                    <h3 class="font-bold text-gray-800">Resource Library</h3>
                    <p class="text-sm text-slate-500">Explore articles, exercises, and audio guides.</p>
                </div>
                <div id="kit-categories" class="flex gap-2 pb-2 overflow-x-auto">
                    ${kitData.categories.map((cat, index) => `<button class="kit-category-btn whitespace-nowrap px-4 py-2 text-sm font-semibold rounded-full ${index === 0 ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-700'}" data-category="${cat.id}">${cat.title}</button>`).join('')}
                </div>
                <div id="kit-resources" class="space-y-3"></div>
            </div>`,
        community: () => `
            <div class="animate-fade-in space-y-4 h-full flex flex-col">
                 <div class="flex gap-2 pb-2 overflow-x-auto">
                    <button class="community-channel-btn px-4 py-2 text-sm font-semibold rounded-full bg-emerald-600 text-white" data-channel="general"># General</button>
                    <button class="community-channel-btn px-4 py-2 text-sm font-semibold rounded-full bg-gray-200 text-gray-700" data-channel="exam_stress"># Exam Stress</button>
                </div>
                <div id="community-posts" class="flex-grow space-y-3 overflow-y-auto"></div>
                <div class="mt-auto pt-2 bg-white">
                    <textarea id="community-post-input" class="input-styled h-20" placeholder="Share something with the community..."></textarea>
                    <button id="community-post-submit" class="btn-primary w-full mt-2">Post Anonymously</button>
                </div>
            </div>`,
        mood: () => `
            <div class="animate-fade-in space-y-4">
                <div id="mood-chart-container" class="p-4 bg-white rounded-lg shadow-sm border"></div>
                <div id="mood-list-container" class="space-y-3"></div>
            </div>`,
    };

    // --- RENDER FUNCTIONS ---
    const renderView = async (viewName) => {
        headerTitle.textContent = viewName.charAt(0).toUpperCase() + viewName.slice(1);
        mainContent.innerHTML = '<div class="text-center text-slate-400">Loading...</div>';

        navButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.view === viewName));

        // Route to the correct render function
        switch (viewName) {
            case 'home':
                renderHome();
                break;
            case 'kit':
                renderKit();
                break;
            case 'community':
                await renderCommunity();
                break;
            case 'mood':
                await renderMood();
                break;
        }
    };

    const renderHome = () => {
        // 1. Immediately render the skeleton UI with placeholders
        mainContent.innerHTML = templates.home();

        // 2. Add event listener for the button right away
        document.getElementById('quick-log-mood-btn').addEventListener('click', () => {
            moodLogModal.classList.remove('hidden');
            moodLogModal.classList.add('flex');
        });

        // 3. Start fetching data and populate sections as data arrives
        loadGreeting();
        loadDashboardInsight();
        loadFeaturedResources();
    };
    
    // --- ASYNCHRONOUS DATA LOADERS FOR HOME ---
    const loadGreeting = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/api/greeting`);
            const data = await res.json();
            const greetingEl = document.getElementById('dashboard-greeting');
            if (greetingEl) greetingEl.textContent = data.greeting;
        } catch (error) {
            console.error("Failed to load greeting:", error);
            const greetingEl = document.getElementById('dashboard-greeting');
            if (greetingEl) greetingEl.textContent = "Welcome Back";
        }
    };

    const loadDashboardInsight = async () => {
        try {
            const res = await fetch(`${API_BASE_URL}/api/dashboard_insight`);
            const data = await res.json();
            const insightEl = document.getElementById('dashboard-insight');
            if (insightEl) insightEl.textContent = data.insight;
        } catch (error) {
            console.error("Failed to load insight:", error);
            const insightEl = document.getElementById('dashboard-insight');
            if (insightEl) insightEl.textContent = "Could not load insight at this time.";
        }
    };

    const loadFeaturedResources = () => {
        // This function now just calls the renderer.
        // The wellBeingKit is already loaded during initializeApp, so it's available.
        renderFeaturedResources();
    };

    // --- OTHER RENDER FUNCTIONS ---
    const renderKit = (initialCategory = 'stress') => {
        mainContent.innerHTML = templates.kit(wellBeingKit);
        renderKitResources(initialCategory);

        document.querySelectorAll('.kit-category-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                document.querySelectorAll('.kit-category-btn').forEach(btn => {
                    btn.classList.remove('bg-emerald-600', 'text-white');
                    btn.classList.add('bg-gray-200', 'text-gray-700');
                });
                e.target.classList.add('bg-emerald-600', 'text-white');
                e.target.classList.remove('bg-gray-200', 'text-gray-700');
                renderKitResources(e.target.dataset.category);
            });
        });
    };

    const renderCommunity = async (initialChannel = 'general') => {
        mainContent.innerHTML = templates.community();
        await renderCommunityPosts(initialChannel);

        document.querySelectorAll('.community-channel-btn').forEach(button => {
            button.addEventListener('click', (e) => {
                document.querySelectorAll('.community-channel-btn').forEach(btn => {
                    btn.classList.remove('bg-emerald-600', 'text-white');
                    btn.classList.add('bg-gray-200', 'text-gray-700');
                });
                e.target.classList.add('bg-emerald-600', 'text-white');
                e.target.classList.remove('bg-gray-200', 'text-gray-700');
                renderCommunityPosts(e.target.dataset.channel);
            });
        });

        document.getElementById('community-post-submit').addEventListener('click', async () => {
            const input = document.getElementById('community-post-input');
            const text = input.value.trim();
            if (text) {
                const activeChannel = document.querySelector('.community-channel-btn.bg-emerald-600').dataset.channel;
                
                const tempPost = { text, date: new Date().toISOString() };
                addPostToCommunityUI(tempPost);
                input.value = '';

                try {
                    await fetch(`${API_BASE_URL}/api/community?channel=${activeChannel}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ text })
                    });
                } catch (error) {
                    console.error('Failed to save post:', error);
                }
            }
        });
    };
    
    const renderMood = async () => {
        mainContent.innerHTML = templates.mood();
        const response = await fetch(`${API_BASE_URL}/api/moodlog`);
        moodLog = await response.json();
        renderMoodChart();
        renderMoodList();
    };

    const renderFeaturedResources = () => {
        const container = document.getElementById('discover-cards');
        if (!container || !wellBeingKit.resources) return;

        const mindfulnessFeature = wellBeingKit.resources.mindfulness?.[0];
        const stressFeature = wellBeingKit.resources.stress?.[0];
        const featured = [mindfulnessFeature, stressFeature].filter(Boolean);

        if (featured.length === 0) {
            container.innerHTML = '<p class="text-slate-500 text-sm">No featured resources available right now.</p>';
            return;
        }

        container.innerHTML = featured.map(item => `
            <div class="bg-white p-4 rounded-lg shadow-sm border flex items-center gap-4 interactive-card cursor-pointer" data-category="${item.category}">
                <span class="text-3xl">${item.icon}</span>
                <div class="pointer-events-none">
                    <p class="font-semibold text-gray-800">${item.title}</p>
                    <p class="text-sm text-slate-500">${item.content.substring(0, 40)}...</p>
                </div>
                <svg class="w-5 h-5 text-slate-400 ml-auto pointer-events-none" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clip-rule="evenodd" /></svg>
            </div>`).join('');
        
        document.querySelectorAll('.interactive-card[data-category]').forEach(card => {
            card.addEventListener('click', () => {
                renderView('kit');
                setTimeout(() => {
                    document.querySelector(`.kit-category-btn[data-category="${card.dataset.category}"]`).click();
                }, 50);
            });
        });
    };

    const renderKitResources = (category) => {
        const container = document.getElementById('kit-resources');
        const resources = wellBeingKit.resources[category] || [];
        if (resources.length === 0) {
            container.innerHTML = '<p class="text-slate-500 text-sm p-4 text-center">No resources in this category yet.</p>';
            return;
        }
        container.innerHTML = resources.map(item => `
            <div class="bg-white p-4 rounded-lg shadow-sm border flex items-start gap-4">
                <span class="text-3xl mt-1">${item.icon}</span>
                <div>
                    <p class="font-semibold text-gray-800">${item.title}</p>
                    <p class="text-sm text-slate-500">${item.content}</p>
                </div>
            </div>
        `).join('');
    };
    
    const renderCommunityPosts = async (channel) => {
        const container = document.getElementById('community-posts');
        const response = await fetch(`${API_BASE_URL}/api/community?channel=${channel}`);
        const posts = await response.json();
        if(posts.length === 0) {
            container.innerHTML = '<p class="text-slate-500 text-sm p-4 text-center">No posts in this channel yet. Be the first!</p>';
            return;
        }
        container.innerHTML = posts.slice().reverse().map(post => `
             <div class="bg-white p-3 rounded-lg shadow-sm border">
                <p class="text-gray-700">${post.text}</p>
                <p class="text-xs text-slate-400 mt-2">${new Date(post.date).toLocaleString()}</p>
            </div>
        `).join('');
    };

    const addPostToCommunityUI = (post) => {
        const container = document.getElementById('community-posts');
        const noPostsMessage = container.querySelector('p');
        if (noPostsMessage) noPostsMessage.remove();

        const postElement = document.createElement('div');
        postElement.className = 'bg-white p-3 rounded-lg shadow-sm border';
        postElement.innerHTML = `
            <p class="text-gray-700">${post.text}</p>
            <p class="text-xs text-slate-400 mt-2">${new Date(post.date).toLocaleString()}</p>
        `;
        container.prepend(postElement);
    };

    const renderMoodChart = () => { /* Logic for rendering chart */ };
    const renderMoodList = () => { /* Logic for rendering list */};

    // --- MODAL & EVENT LISTENERS ---
    document.getElementById('logout-button').addEventListener('click', () => {
        sessionStorage.removeItem('isLoggedIn');
        window.location.href = '/';
    });

    navButtons.forEach(button => {
        button.addEventListener('click', () => renderView(button.dataset.view));
    });
    
    document.getElementById('close-mood-modal-btn').addEventListener('click', () => {
        moodLogModal.classList.add('hidden');
        moodLogModal.classList.remove('flex');
    });

    document.getElementById('save-mood-btn').addEventListener('click', async () => {
        const rating = document.getElementById('mood-slider').value;
        const notes = document.getElementById('mood-notes').value;
        const response = await fetch(`${API_BASE_URL}/api/moodlog`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rating: parseInt(rating), notes })
        });
        const newLog = await response.json();
        moodLog.push(newLog.log);

        moodLogModal.classList.add('hidden');
        moodLogModal.classList.remove('flex');
        
        if (document.querySelector('.nav-button.active[data-view="mood"]')) {
            renderMoodChart();
            renderMoodList();
        }
    });

    // --- INITIALIZATION ---
    const initializeApp = async () => {
        try {
            const kitResponse = await fetch(`${API_BASE_URL}/api/wellbeing_kit`);
            if (!kitResponse.ok) throw new Error('Failed to fetch kit');
            
            wellBeingKit = await kitResponse.json();
            
            await renderView('home');
        } catch (error) {
            console.error("Failed to initialize app:", error);
            mainContent.innerHTML = `<p class="text-center text-red-500">Could not connect to the server.</p>`;
        }
    };

    initializeApp();
});

