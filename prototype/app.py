from flask import Flask, render_template, request, jsonify
import joblib
import re
import nltk
from nltk.corpus import stopwords
from nltk.tokenize import word_tokenize

nltk.download('punkt')
nltk.download('stopwords')

app = Flask(__name__)

class NewsPredictor:
    def __init__(self, model_path, vectorizer_path):
        self.model = joblib.load(model_path)
        self.vectorizer = joblib.load(vectorizer_path)
        self.stop_words = set(stopwords.words('english'))
    
    def clean_text(self, text):
        text = text.lower()
        text = re.sub(r'http\S+|www\S+|https\S+', '', text)
        text = re.sub(r'[^a-zA-Z\s]', '', text)
        text = re.sub(r'\s+', ' ', text).strip()
        return text
    
    def tokenize(self, text):
        tokens = word_tokenize(text)
        tokens = [t for t in tokens if t not in self.stop_words and len(t) > 2]
        return ' '.join(tokens)
    
    def predict(self, text):
        cleaned = self.clean_text(text)
        tokenized = self.tokenize(cleaned)
        vector = self.vectorizer.transform([tokenized])
        pred = self.model.predict(vector)[0]
        prob = self.model.predict_proba(vector)[0][1]
        return pred, prob

predictor = NewsPredictor('models/fake_news_model.pkl', 'models/tfidf_vectorizer.pkl')

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    data = request.get_json()
    text = data.get('text', '')
    pred, prob = predictor.predict(text)
    label = 'Fake' if pred == 1 else 'Real'
    return jsonify({'prediction': label, 'confidence': float(prob)})

if __name__ == '__main__':
    app.run(debug=True)