from flask import Flask, render_template, request, jsonify
import pickle
import re
import nltk
import os
from datetime import datetime
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize
import warnings
warnings.filterwarnings('ignore')

nltk.download('punkt', quiet=True)
nltk.download('stopwords', quiet=True)

app = Flask(__name__)

class DataPreprocessor:
    def __init__(self):
        self.stop_words = set(stopwords.words('english'))
        self.custom_stopwords = {'said', 'would', 'could', 'also', 'one', 'two', 'three'}
        self.stop_words.update(self.custom_stopwords)
    
    def clean_text(self, text):
        if not text:
            return ""
        text = text.lower()
        text = re.sub(r'http\S+|www\S+|https\S+', '', text)
        text = re.sub(r'[^a-zA-Z\s]', '', text)
        text = re.sub(r'\s+', ' ', text).strip()
        return text
    
    def tokenize_and_remove_stopwords(self, text):
        if not text:
            return ""
        tokens = word_tokenize(text)
        tokens = [t for t in tokens if t not in self.stop_words and len(t) > 2]
        return ' '.join(tokens)

print("="*50)
print("LOADING MODELS (PROTOCOL 0 - NO NUMPY)")
print("="*50)

# Check files exist
files = ['model.pkl', 'vectorizer.pkl', 'preprocessor.pkl']
missing = [f for f in files if not os.path.exists(f)]
if missing:
    print(f"❌ Missing files: {missing}")
    print("\n📁 Download fresh files from Colab with protocol 0")
    exit()

try:
    with open('model.pkl', 'rb') as f:
        model = pickle.load(f)
    print("✅ Model loaded")
    
    with open('vectorizer.pkl', 'rb') as f:
        vectorizer = pickle.load(f)
    print("✅ Vectorizer loaded")
    
    # Test vectorizer
    test_vec = vectorizer.transform(["test"])
    print(f"✅ Vectorizer has {test_vec.shape[1]} features")
    
    with open('preprocessor.pkl', 'rb') as f:
        preprocessor = pickle.load(f)
    print("✅ Preprocessor loaded")
    
    print("✅ ALL MODELS LOADED SUCCESSFULLY!")
    
except Exception as e:
    print(f"❌ Error: {e}")
    exit()

@app.route('/', methods=['GET', 'POST'])
def index():
    result = None
    error = None
    text = ''
    
    if request.method == 'POST':
        text = request.form.get('text', '').strip()
        
        if not text:
            error = 'Please enter some text'
        elif len(text) < 20:
            error = 'Please enter at least 20 characters'
        else:
            try:
                cleaned = preprocessor.clean_text(text)
                tokenized = preprocessor.tokenize_and_remove_stopwords(cleaned)
                vector = vectorizer.transform([tokenized])
                
                pred = model.predict(vector)[0]
                proba = model.predict_proba(vector)[0]
                
                result = {
                    'prediction': 'Fake' if pred == 1 else 'Real',
                    'confidence_fake': f"{proba[1]*100:.1f}%",
                    'confidence_real': f"{proba[0]*100:.1f}%",
                    'confidence': f"{max(proba)*100:.1f}%",
                    'text_length': len(text),
                    'word_count': len(text.split()),
                    'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                }
                print(f"✅ Prediction: {result['prediction']}")
                
            except Exception as e:
                error = f'Error: {str(e)}'
                print(f"❌ Error: {e}")
    
    return render_template('index.html', result=result, error=error, text=text)

@app.route('/about')
def about():
    return render_template('about.html')

if __name__ == '__main__':
    print("\n🚀 Starting Fake News Detector...")
    print("📍 http://127.0.0.1:5000")
    app.run(debug=True, host='0.0.0.0', port=5000)