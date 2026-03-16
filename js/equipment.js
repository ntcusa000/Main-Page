/**
 * 器材借用系統
 * 從 Google Sheets 讀取器材總表資料並渲染至頁面
 */

const EQUIPMENT_SHEET_ID = CONFIG.equipment.sheetId;
const EQUIPMENT_GID = CONFIG.equipment.gid;

/**
 * 透過 JSONP 從 Google Visualization API 讀取器材資料
 */
function fetchEquipmentData(callback) {
    const callbackName = 'equipmentCallback_' + Math.floor(Math.random() * 100000);
    const scriptUrl = `https://docs.google.com/spreadsheets/d/${EQUIPMENT_SHEET_ID}/gviz/tq?tqx=responseHandler:${callbackName}&tq=SELECT A, B, C&gid=${EQUIPMENT_GID}`;

    window[callbackName] = function (json) {
        delete window[callbackName];
        document.body.removeChild(scriptElement);

        try {
            const rows = json.table.rows.map(row => ({
                id: row.c[0] ? (row.c[0].v || '') : '',
                name: row.c[1] ? (row.c[1].v || '') : '',
                total: row.c[2] ? (row.c[2].v || '') : ''
            }));
            if (callback) callback(rows);
        } catch (err) {
            console.error('讀取器材資料時發生錯誤:', err);
            showEquipmentError();
        }
    };

    const scriptElement = document.createElement('script');
    scriptElement.src = scriptUrl;
    scriptElement.onerror = function () {
        console.error('無法透過 JSONP 載入器材資料');
        showEquipmentError();
        delete window[callbackName];
        if (scriptElement.parentNode) {
            document.body.removeChild(scriptElement);
        }
    };
    document.body.appendChild(scriptElement);
}

/**
 * 將原始列資料分組為分類結構
 * 規則：編號欄為空時視為分類標題列
 */
function groupEquipmentData(rows) {
    const categories = [];
    let currentCategory = { name: '一般器材', items: [] };

    for (const row of rows) {
        const idStr = String(row.id).trim();
        const nameStr = String(row.name).trim();
        const totalVal = row.total;

        // 跳過表頭列（編號/器材/總數）
        if (idStr === '編號') continue;

        // 分類標題列：id 有值（分類名稱）但 name 為空
        if (idStr && !nameStr) {
            if (currentCategory.items.length > 0) {
                categories.push(currentCategory);
            }
            currentCategory = { name: idStr, items: [] };
        } else if (idStr && nameStr) {
            // 器材項目列
            currentCategory.items.push({
                id: idStr,
                name: nameStr,
                total: totalVal
            });
        }
    }

    // 推入最後一個分類
    if (currentCategory.items.length > 0) {
        categories.push(currentCategory);
    }

    return categories;
}

/**
 * 為每個分類選擇對應圖示
 */
function getCategoryIcon(name) {
    const iconMap = {
        '投影音響類': 'fa-video',
        '椅子': 'fa-chair',
        '旗座': 'fa-flag',
        '架子': 'fa-grip-vertical',
        '麥克風': 'fa-microphone',
        '延長線': 'fa-plug'
    };
    return iconMap[name] || 'fa-box';
}

/**
 * 將分類資料渲染至頁面
 */
function renderEquipmentList(categories) {
    const container = document.getElementById('equipment-list');
    if (!container) return;

    container.innerHTML = '';

    categories.forEach(category => {
        const icon = getCategoryIcon(category.name);
        const itemsHtml = category.items.map(item => `
            <div class="eq-item">
                <span class="eq-id">${escapeHtml(String(item.id))}</span>
                <span class="eq-name">${escapeHtml(item.name)}</span>
                <span class="eq-total">${escapeHtml(String(item.total))}</span>
            </div>
        `).join('');

        const categoryHtml = `
            <div class="eq-category-card">
                <div class="eq-category-header">
                    <i class="fas ${icon}"></i>
                    <h3>${escapeHtml(category.name)}</h3>
                </div>
                <div class="eq-category-body">
                    <div class="eq-item eq-item-header">
                        <span class="eq-id">編號</span>
                        <span class="eq-name">器材名稱</span>
                        <span class="eq-total">總數</span>
                    </div>
                    ${itemsHtml}
                </div>
            </div>
        `;
        container.innerHTML += categoryHtml;
    });
}

function showEquipmentError() {
    const container = document.getElementById('equipment-list');
    if (container) {
        container.innerHTML = `
            <div class="eq-error">
                <i class="fas fa-exclamation-triangle"></i>
                <p>無法載入器材清單，請稍後再試。</p>
            </div>
        `;
    }
}

// HTML 跳脫
function escapeHtml(text) {
    if (!text) return '';
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

let equipmentLoaded = false;
function checkAndRenderEquipment() {
    if (equipmentLoaded) return;
    
    const container = document.getElementById('equipment-list');
    if (!container) return;

    fetchEquipmentData(rows => {
        const categories = groupEquipmentData(rows);
        renderEquipmentList(categories);
        equipmentLoaded = true;
    });
}

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    // 若初始頁面就是在 equipment，則直接載入
    let hash = window.location.hash || '#home';
    if (hash === '#equipment') {
        checkAndRenderEquipment();
    }
});
