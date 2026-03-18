from flask import Flask, jsonify, request, render_template
from flask_cors import CORS
import json
import os
from datetime import datetime
import pytz

# --- CONFIGURATION ---
app = Flask(__name__, template_folder='templates', static_folder='static')
CORS(app)
LOG_FILE = "mood_log.json"
COMMUNITY_LOG_FILE = "community_posts.json"

# --- MOCK DATA & HELPERS ---
# (Helper functions for loading/saving JSON and wellbeing kit data remain the same)
# ... (Previous helper functions are omitted for brevity but should be included here) ...

def get_wellbeing_kit_data():
    """ Provides a structured library of well-being resources. """
    return {
        "categories": [
            {"id": "stress", "title": "Stress Management"},
            {"id": "mindfulness", "title": "Mindfulness & Meditation"},
            {"id": "study", "title": "Study Skills"},
        ],
        "resources": {
            "stress": [
                {"type": "article", "title": "Understanding the Stress Response", "content": "Learn what happens in your body when you feel stressed and how to manage it.", "icon": "🧠"},
                {"type": "exercise", "title": "The 5-4-3-2-1 Grounding Technique", "content": "A simple technique to use during moments of high anxiety to ground yourself in the present.", "icon": "🧘"},
            ],
            "mindfulness": [
                {"type": "audio", "title": "5-Minute Breathing Meditation", "content": "A short, guided audio session to help you reset your mind.", "icon": "🎧"},
                {"type": "article", "title": "What is Mindfulness?", "content": "An introduction to the practice of mindfulness and its benefits for students.", "icon": "📄"},
            ],
            "study": [
                {"type": "article", "title": "The Pomodoro Technique", "content": "Learn how to use timed intervals to maximize focus and prevent burnout.", "icon": "🍅"},
                {"type": "video", "title": "How to Organize Your Study Space", "content": "A short video with tips for creating an effective learning environment.", "icon": "📺"},
            ]
        }
    }

def load_json_data(filename):
    if not os.path.exists(filename):
        if "community" in filename:
            return {
                "general": [{"date": "2023-10-27T10:00:00Z", "text": "Just took a walk around campus, it really cleared my head."}],
                "exam_stress": [{"date": "2023-10-26T15:30:00Z", "text": "Feeling a bit overwhelmed with midterms, but we can get through this!"}]
            }
        return []
    try:
        with open(filename, 'r') as f: return json.load(f)
    except (json.JSONDecodeError, FileNotFoundError): return []

def save_json_data(data, filename):
    with open(filename, 'w') as f: json.dump(data, f, indent=4)


# --- API ENDPOINTS ---

@app.route('/api/greeting')
def get_greeting():
    """Provides a time-sensitive greeting."""
    # Using a specific timezone, e.g., India Standard Time
    tz = pytz.timezone('Asia/Kolkata')
    current_hour = datetime.now(tz).hour
    if 5 <= current_hour < 12:
        greeting = "Good morning"
    elif 12 <= current_hour < 18:
        greeting = "Good afternoon"
    else:
        greeting = "Good evening"
    return jsonify({"greeting": f"{greeting}, kaif"})

# ... (Previous API endpoints for moodlog, community, etc., remain largely the same) ...
# ... They are omitted for brevity but should be included here ...

@app.route('/api/dashboard_insight')
def get_dashboard_insight():
    mood_data = load_json_data(LOG_FILE)
    if not mood_data:
        return jsonify({"insight": "Log your mood to see your wellness insights."})
    
    avg_rating = sum(log['rating'] for log in mood_data) / len(mood_data)
    if avg_rating > 7:
        insight = f"Your average mood rating is {avg_rating:.1f}/10. Keep up the great work!"
    elif avg_rating < 4:
        insight = f"Your average mood rating is {avg_rating:.1f}/10. Remember the resources in the Well-being Kit are here for you."
    else:
        insight = f"Your average mood rating is {avg_rating:.1f}/10. Check in with the AI coach if you'd like to talk."
    return jsonify({"insight": insight})

@app.route('/api/wellbeing_kit')
def get_kit():
    return jsonify(get_wellbeing_kit_data())

# A more advanced chatbot
@app.route('/api/chatbot', methods=['POST'])
def handle_chatbot():
    data = request.json
    user_message = data['message'].lower()
    
    response = "I'm here to listen. Tell me more."
    if 'stress' in user_message or 'anxious' in user_message:
        response = "It sounds like things are stressful right now. Can you tell me what's one specific thought that is bothering you the most?"
    elif 'sad' in user_message or 'down' in user_message:
        response = "I'm sorry to hear that. It's okay to feel sad. What's been on your mind?"
    elif 'exam' in user_message or 'study' in user_message:
        response = "Exams can be tough. Have you tried the Pomodoro Technique? You can find it in the Well-being Kit. Taking short breaks can really help."

    return jsonify({"response": response})

@app.route('/api/moodlog', methods=['GET', 'POST'])
def handle_mood_log():
    mood_data = load_json_data(LOG_FILE)
    if request.method == 'POST':
        new_log = request.json
        new_log['timestamp'] = datetime.now().isoformat()
        mood_data.append(new_log)
        save_json_data(mood_data, LOG_FILE)
        return jsonify({"status": "success", "log": new_log})
    return jsonify(mood_data)

@app.route('/api/community', methods=['GET', 'POST'])
def handle_community_posts():
    community_data = load_json_data(COMMUNITY_LOG_FILE)
    channel = request.args.get('channel', 'general')
    if request.method == 'POST':
        new_post = request.json
        new_post['date'] = datetime.now().isoformat()
        if channel not in community_data: community_data[channel] = []
        community_data[channel].append(new_post)
        save_json_data(community_data, COMMUNITY_LOG_FILE)
        return jsonify({"status": "success", "post": new_post})
    return jsonify(community_data)
    
# --- PAGE RENDERING ---

@app.route('/')
def serve_index():
    return render_template('index.html')

@app.route('/hub')
def serve_hub():
    return render_template('wellness_hub.html')

# --- RUN THE APP ---
if __name__ == '__main__':
    app.run(debug=True, port=5000)

