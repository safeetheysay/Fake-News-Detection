
    const newsInput = document.getElementById('newsInput');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const clearBtn = document.getElementById('clearBtn');
    const analyzeUrlBtn = document.getElementById('analyzeUrlBtn');
    const urlInput = document.getElementById('urlInput');
    const charCount = document.getElementById('charCount');
    const loading = document.getElementById('loading');
    const resultContainer = document.getElementById('resultContainer');

    let currentResult = null;

    // Character counter
    newsInput.addEventListener('input', () => {
        charCount.textContent = newsInput.value.length;
    });

    // Clear button
    clearBtn.addEventListener('click', () => {
        newsInput.value = '';
        urlInput.value = '';
        charCount.textContent = '0';
        resultContainer.classList.remove('show');
        loading.classList.remove('active');
        currentResult = null;
    });

    // Example buttons
    document.querySelectorAll('.example-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            newsInput.value = btn.dataset.text;
            charCount.textContent = newsInput.value.length;
            newsInput.focus();
            resultContainer.classList.remove('show');
        });
    });

    // Analyze text form submit
    document.getElementById('analyzeForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = newsInput.value.trim();
        if (!text) {
            showToast('Please enter some text to analyze', 'error');
            return;
        }
        if (text.length < 20) {
            showToast('Please enter at least 20 characters for accurate analysis', 'error');
            return;
        }
        await analyzeText(text);
    });

    // Analyze URL button
    analyzeUrlBtn.addEventListener('click', async () => {
        const url = urlInput.value.trim();
        if (!url) {
            showToast('Please enter a URL to analyze', 'error');
            return;
        }
        await analyzeURL(url);
    });

    async function analyzeText(text) {
        loading.classList.add('active');
        resultContainer.classList.remove('show');
        analyzeBtn.disabled = true;

        try {
            console.log('Sending text for analysis...');
            const response = await fetch('/predict', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ text: text })
            });

            console.log('Response status:', response.status);
            const data = await response.json();
            console.log('Response data:', data);

            if (data.error) {
                showToast(data.error, 'error');
                return;
            }

            if (data.prediction) {
                currentResult = data;
                displayResults(data);
                showToast('Analysis complete!', 'success');
            } else {
                showToast('Unexpected response from server', 'error');
            }

        } catch (error) {
            console.error('Error:', error);
            showToast('An error occurred. Please try again.', 'error');
        } finally {
            loading.classList.remove('active');
            analyzeBtn.disabled = false;
        }
    }

    async function analyzeURL(url) {
        loading.classList.add('active');
        resultContainer.classList.remove('show');
        analyzeUrlBtn.disabled = true;

        try {
            const response = await fetch('/analyze_url', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ url: url })
            });

            const data = await response.json();
            console.log('URL analysis response:', data);

            if (data.error) {
                showToast(data.error, 'error');
                return;
            }

            if (data.prediction) {
                currentResult = data;
                displayResults(data);
                showToast('Analysis complete!', 'success');
            } else {
                showToast('Unexpected response from server', 'error');
            }

        } catch (error) {
            console.error('Error:', error);
            showToast('An error occurred. Please try again.', 'error');
        } finally {
            loading.classList.remove('active');
            analyzeUrlBtn.disabled = false;
        }
    }

    function displayResults(data) {
        console.log('Displaying results:', data);
        
        const isFake = data.prediction === 'Fake';
        const confidence = data.confidence || 0;
        const realProb = data.confidence_real || 0;
        const fakeProb = data.confidence_fake || 0;

        // Status
        document.getElementById('resultIcon').textContent = isFake ? '⚠️' : '✅';
        const statusEl = document.getElementById('resultStatus');
        statusEl.textContent = isFake ? 'FAKE NEWS' : 'REAL NEWS';
        statusEl.className = 'result-status ' + (isFake ? 'fake' : 'real');

        // Progress bar
        const progressBar = document.getElementById('progressBar');
        progressBar.style.width = (confidence * 100) + '%';
        progressBar.className = 'progress-bar ' + (isFake ? 'fake' : 'real');

        // Confidence numbers
        document.getElementById('confidenceDisplay').textContent = (confidence * 100).toFixed(1) + '%';
        document.getElementById('realProb').textContent = (realProb * 100).toFixed(1) + '%';
        document.getElementById('fakeProb').textContent = (fakeProb * 100).toFixed(1) + '%';

        // Meta
        document.getElementById('wordCount').textContent = data.word_count || 0;
        document.getElementById('charCountResult').textContent = data.text_length || 0;
        document.getElementById('timestamp').textContent = data.timestamp || new Date().toLocaleString();

        // Show results
        resultContainer.classList.add('show');
        resultContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Report buttons
    document.getElementById('reportRealBtn').addEventListener('click', () => {
        if (currentResult) {
            showToast('✅ Reported as REAL news. Thank you for your feedback!', 'success');
        }
    });

    document.getElementById('reportFakeBtn').addEventListener('click', () => {
        if (currentResult) {
            showToast('⚠️ Reported as FAKE news. Thank you for your feedback!', 'success');
        }
    });

    // Copy result
    document.getElementById('copyResultBtn').addEventListener('click', () => {
        if (currentResult) {
            const text = `Fake News Detection Result:\nPrediction: ${currentResult.prediction}\nConfidence: ${(currentResult.confidence * 100).toFixed(1)}%\nReal Probability: ${(currentResult.confidence_real * 100).toFixed(1)}%\nFake Probability: ${(currentResult.confidence_fake * 100).toFixed(1)}%\nWords: ${currentResult.word_count}\nTimestamp: ${currentResult.timestamp}`;
            navigator.clipboard.writeText(text).then(() => {
                showToast('📋 Result copied to clipboard!', 'success');
            }).catch(() => {
                showToast('Failed to copy. Please copy manually.', 'error');
            });
        }
    });

    function showToast(message, type = 'info') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = 'toast show ' + type;
        clearTimeout(toast._timeout);
        toast._timeout = setTimeout(() => {
            toast.classList.remove('show');
        }, 4000);
    }
