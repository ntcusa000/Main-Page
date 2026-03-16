/**
 * 公開文件區
 * 嵌入 Google Drive 公開資料夾檢視
 */
const DRIVE_FOLDER_ID = CONFIG.documents.driveFolderId;

function renderDriveFolder() {
    const container = document.getElementById('drive-iframe-container');
    const loadingState = document.getElementById('drive-loading-state');
    if (!container) return;
    
    // Check if map already has iframe avoiding double loading
    if (container.innerHTML.trim() !== '') return;

    if (loadingState) {
        loadingState.style.display = 'block';
    }

    const embedUrl = `https://drive.google.com/embeddedfolderview?id=${DRIVE_FOLDER_ID}#list`;

    container.innerHTML = `
        <iframe src="${embedUrl}" class="drive-embed" width="100%" height="100%" frameborder="0" onload="if(document.getElementById('drive-loading-state')) document.getElementById('drive-loading-state').style.display='none';"></iframe>
        <div class="drive-fallback" style="text-align: center; margin-top: 20px;">
            <p>如果文件清單未正常顯示，請直接前往 Google Drive 查看：</p>
            <a href="https://drive.google.com/drive/folders/${DRIVE_FOLDER_ID}" target="_blank" style="color: var(--primary-color);">
                <i class="fas fa-external-link-alt"></i> 開啟 Google Drive
            </a>
        </div>
    `;
}
