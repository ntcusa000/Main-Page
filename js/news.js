/**
 * News System Controller
 * Fetches data from Google Sheets via Visualization API (JSONP)
 */

const SHEET_ID = CONFIG.news.sheetId;

// Global store for news data
let textNewsCache = [];

/**
 * Parses the Google Viz API JSON response using JSONP to bypass CORS.
 */
function fetchNewsData(callback) {
    // Define a unique global callback name
    const callbackName = 'googleVizCallback_' + Math.floor(Math.random() * 100000);

    // Create the script URL with the callback
    const scriptUrl = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=responseHandler:${callbackName}&tq=SELECT A, B, C`;

    // Define the global callback
    window[callbackName] = function (json) {
        // Cleanup
        delete window[callbackName];
        document.body.removeChild(scriptElement);

        try {
            // Extract rows
            const rows = json.table.rows.map(row => {
                // Formatting date/values safely
                const date = row.c[0] ? (row.c[0].f || row.c[0].v) : '';
                const title = row.c[1] ? (row.c[1].v) : '';
                const link = row.c[2] ? (row.c[2].v) : '#';
                return { date, title, link };
            });

            textNewsCache = rows;
            if (callback) callback(rows);
        } catch (err) {
            console.error('Error parsing news data:', err);
            showError();
        }
    };

    // Create and inject script tag
    const scriptElement = document.createElement('script');
    scriptElement.src = scriptUrl;
    scriptElement.onerror = function () {
        console.error('Error loading news script via JSONP');
        showError();
        delete window[callbackName];
        if (scriptElement.parentNode) {
            document.body.removeChild(scriptElement);
        }
    };
    document.body.appendChild(scriptElement);
}

function showError() {
    const container = document.getElementById('news-loading-state');
    if (container) container.innerHTML = '<p class="error-message">無法載入公告資料</p>';
}

/**
 * Render logic for Index Page (Latest 3)
 */
function renderIndexNews() {
    const container = document.getElementById('latest-news-container');
    if (!container) return;

    fetchNewsData((data) => {
        container.innerHTML = ''; // Clear loading state

        const latestNews = [...data].reverse().slice(0, 3);

        latestNews.forEach((item, index) => {
            const safeTitle = escapeHtml(item.title);
            const safeDate = escapeHtml(item.date);
            const safeLink = encodeURIComponent(item.link);
            const detailUrl = `#news-detail?title=${encodeURIComponent(item.title)}&date=${encodeURIComponent(item.date)}&doc=${safeLink}`;

            const html = `
                <a href="${detailUrl}" class="news-item-link" style="text-decoration: none;">
                    <div class="news-item" style="padding: 12px; border-radius: 8px; background: var(--bg-color); transition: background 0.2s;">
                        <h4 style="margin-bottom: 4px; color: var(--text-primary); font-size: 16px;">${safeTitle}</h4>
                        <span class="date" style="font-size: 13px; color: var(--text-light);"><i class="far fa-calendar-alt"></i> ${safeDate}</span>
                    </div>
                </a>
            `;
            container.innerHTML += html;
        });
    });
}

/**
 * Render logic for All News Page
 */
function renderAllNews() {
    const container = document.getElementById('all-news-container');
    if (!container) return;

    fetchNewsData((data) => {
        container.innerHTML = '';
        const allNews = [...data].reverse();

        allNews.forEach((item) => {
            const safeTitle = escapeHtml(item.title);
            const safeDate = escapeHtml(item.date);
            const safeLink = encodeURIComponent(item.link);
            const detailUrl = `#news-detail?title=${encodeURIComponent(item.title)}&date=${encodeURIComponent(item.date)}&doc=${safeLink}`;

            const html = `
                <a href="${detailUrl}" class="news-bookmark-card">
                    <div class="bookmark-date">
                        <i class="far fa-calendar-alt"></i> ${safeDate}
                    </div>
                    <div class="bookmark-content">
                        <h3 class="bookmark-title">${safeTitle}</h3>
                    </div>
                    <div class="bookmark-action">
                        閱讀更多 <i class="fas fa-arrow-right"></i>
                    </div>
                </a>
            `;
            container.innerHTML += html;
        });
    });
}

/**
 * Render logic for Detail Page
 */
function renderNewsDetail(searchStr = null) {
    // Determine the query string to parse
    let queryStr = '';
    if (searchStr) {
        queryStr = searchStr; // Passed directly from router (e.g., 'title=...&date=...')
    } else {
        // Fallback: extract from window.location.hash
        const hashParts = window.location.hash.split('?');
        if (hashParts.length > 1) {
            queryStr = hashParts[1];
        }
    }

    const params = new URLSearchParams(queryStr);
    const title = params.get('title');
    const date = params.get('date');
    const docUrl = params.get('doc');

    if (!title || !docUrl) {
        document.body.innerHTML = '<div class="container" style="padding-top:100px;"><h1>無效的公告連結</h1><a href="index.html">返回首頁</a></div>';
        return;
    }

    document.getElementById('news-title').textContent = title;
    document.getElementById('news-date').textContent = "發布日期: " + date;

    // Convert standard Edit link to Export Txt link
    let exportUrl = docUrl;
    const docIdMatch = docUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);

    if (docIdMatch && docIdMatch[1]) {
        exportUrl = `https://docs.google.com/document/d/${docIdMatch[1]}/export?format=txt`;

        // Fetch the raw text content
        fetch(exportUrl)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.text();
            })
            .then(text => {
                const safeText = escapeHtml(text);
                const articleContent = document.getElementById('news-content');
                if (articleContent) {
                    articleContent.innerHTML = safeText;
                }
            })
            .catch(error => {
                console.error('Error fetching document content:', error);
                const articleContent = document.getElementById('news-content');
                if (articleContent) {
                    articleContent.innerHTML = `
                        <div style="text-align: center; color: var(--error); padding: 50px;">
                            <i class="fas fa-exclamation-triangle fa-2x" style="margin-bottom: 10px;"></i>
                            <p>無法讀取公告內容。</p>
                            <p style="font-size: 0.9rem; color: var(--text-secondary); margin-top: 10px;">
                                系統可能遭遇跨網域(CORS)限制，或該文件未開放「知道連結的人皆可讀取」權限。<br>
                                如果您是管理員，請確認 Google Docs 共用權限設定。
                            </p>
                            <a href="${docUrl}" target="_blank" style="display: inline-block; margin-top: 20px; padding: 10px 20px; background: var(--primary-color); color: white; border-radius: 5px; text-decoration: none;">直接開啟文件閱讀</a>
                        </div>
                    `;
                }
            });
    } else {
        const articleContent = document.getElementById('news-content');
        if (articleContent) {
            articleContent.innerHTML = '<div style="text-align: center; padding: 50px;">無效的文件連結格式。</div>';
        }
    }
}

// Utility
function escapeHtml(text) {
    if (!text) return '';
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Initializer
document.addEventListener('DOMContentLoaded', () => {
    let hash = window.location.hash || '#home';
    if (hash === '#home' || hash === '#all-news') {
        renderIndexNews();
    }
});
