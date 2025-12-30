// --- START OF FILE script.js ---

document.addEventListener('DOMContentLoaded', async () => {
    const uploadArea = document.querySelector('.upload-area');
    const fileInput = document.getElementById('image-upload');
    const thumbnailsContainer = document.getElementById('thumbnails-container');
    const promptInput = document.getElementById('prompt-input');
    const apiKeyInput = document.getElementById('api-key-input');
    const generateBtn = document.getElementById('generate-btn');
    const btnText = generateBtn.querySelector('.btn-text');
    const spinner = generateBtn.querySelector('.spinner');
    const resultContainer = document.getElementById('result-media-container');
    const apiKeySection = document.querySelector('.api-key-section');

    let selectedFiles = [];

    try {
        const response = await fetch('/api/key-status');
        if (response.ok) {
            const data = await response.json();
            if (data.isSet) {
                apiKeySection.style.display = 'none';
            }
        }
    } catch (error) {
        console.error("无法检查 API key 状态:", error);
    }

    // ... (拖放和文件处理等未修改的代码)
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, preventDefaults, false);
    });
    function preventDefaults(e) { e.preventDefault(); e.stopPropagation(); }
    ['dragenter', 'dragover'].forEach(eventName => {
        uploadArea.addEventListener(eventName, () => uploadArea.classList.add('drag-over'));
    });
    ['dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, () => uploadArea.classList.remove('drag-over'));
    });
    uploadArea.addEventListener('drop', (e) => {
        const files = Array.from(e.dataTransfer.files).filter(file => file.type.startsWith('image/'));
        handleFiles(files);
    });
    fileInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files).filter(file => file.type.startsWith('image/'));
        handleFiles(files);
    });
    function handleFiles(files) {
        const [file] = files;
        if (!file) {
            return;
        }
        selectedFiles = [file];
        thumbnailsContainer.innerHTML = '';
        createThumbnail(file);
    }
    function createThumbnail(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'thumbnail-wrapper';
            const img = document.createElement('img');
            img.src = e.target.result;
            img.alt = file.name;
            const removeBtn = document.createElement('button');
            removeBtn.className = 'remove-btn';
            removeBtn.innerHTML = '×';
            removeBtn.onclick = () => {
                selectedFiles = selectedFiles.filter(f => f.name !== file.name);
                wrapper.remove();
            };
            wrapper.appendChild(img);
            wrapper.appendChild(removeBtn);
            thumbnailsContainer.appendChild(wrapper);
        };
        reader.readAsDataURL(file);
    }

    generateBtn.addEventListener('click', async () => {
        if (apiKeySection.style.display !== 'none' && !apiKeyInput.value.trim()) {
            alert('请输入 OpenAI API 密钥');
            return;
        }
        if (selectedFiles.length === 0) {
            alert('请选择至少一张图片');
            return;
        }
        if (!promptInput.value.trim()) {
            alert('请输入提示词');
            return;
        }

        setLoading(true);
        try {
            updateResultStatus('正在请求模型生成视频...');
            const base64Image = await fileToBase64(selectedFiles[0]);
            const response = await fetch('/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt: promptInput.value,
                    images: [base64Image],
                    apikey: apiKeyInput.value
                })
            });

            const data = await response.json();

            if (data.error) {
                throw new Error(data.error);
            }

            if (data.videoUrl) {
                displayResult(data.videoUrl);
                return;
            }

            throw new Error('收到了未知的服务器响应');
        } catch (error) {
            // 最终的错误处理
            updateResultStatus(`生成失败: ${error.message}`);
        } finally {
            // 无论成功失败，最终都解除加载状态
            setLoading(false);
        }
    });

    function setLoading(isLoading) {
        generateBtn.disabled = isLoading;
        btnText.textContent = isLoading ? '正在生成...' : '生成';
        spinner.classList.toggle('hidden', !isLoading);
    }

    function fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }
    
    // 新增：用于在结果区域显示状态文本
    function updateResultStatus(text) {
        resultContainer.innerHTML = `<p>${text}</p>`;
    }

    function displayResult(videoUrl) {
        resultContainer.innerHTML = '';
        const video = document.createElement('video');
        video.src = videoUrl;
        video.controls = true;
        video.playsInline = true;
        video.loop = true;
        resultContainer.appendChild(video);
    }
});

// --- END OF FILE script.js ---
