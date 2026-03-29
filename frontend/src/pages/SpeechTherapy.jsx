import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Mic,
  Volume2,
  CheckCircle2,
  XCircle,
  Play,
  Pause,
  RotateCcw,
  BookOpen,
  MessageSquare,
  Target,
  TrendingUp,
  Brain,
  Clock,
  Award
} from "lucide-react";

const EXERCISE_CATEGORIES = [
  {
    id: 'pronunciation',
    title: 'Pronunciation Practice',
    icon: Volume2,
    description: 'Practice clear pronunciation of challenging sounds',
    difficulty: ['beginner', 'intermediate', 'advanced']
  },
  {
    id: 'articulation',
    title: 'Articulation Exercises',
    icon: MessageSquare,
    description: 'Strengthen speech muscles and clarity',
    difficulty: ['beginner', 'intermediate', 'advanced']
  },
  {
    id: 'reading',
    title: 'Reading Comprehension',
    icon: BookOpen,
    description: 'Read aloud and improve fluency',
    difficulty: ['beginner', 'intermediate', 'advanced']
  },
  {
    id: 'word_finding',
    title: 'Word Finding',
    icon: Brain,
    description: 'Improve word recall and vocabulary',
    difficulty: ['beginner', 'intermediate', 'advanced']
  },
  {
    id: 'conversation',
    title: 'Conversation Practice',
    icon: Target,
    description: 'Practice real-world communication scenarios',
    difficulty: ['intermediate', 'advanced']
  }
];

export default function SpeechTherapyPage() {
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState('beginner');
  const [currentExercise, setCurrentExercise] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [exerciseComplete, setExerciseComplete] = useState(false);
  const [progressData, setProgressData] = useState(null);
  const [sessionHistory, setSessionHistory] = useState([]);

  useEffect(() => {
    loadProgressData();
    loadSessionHistory();
  }, []);

  const loadProgressData = async () => {
    try {
      const user = await base44.auth.me();
      // Load user's speech therapy progress from a tracking entity
      // For now, using localStorage as fallback
      const stored = localStorage.getItem(`speech_therapy_progress_${user.email}`);
      if (stored) {
        setProgressData(JSON.parse(stored));
      }
    } catch (error) {
      console.error("Error loading progress:", error);
    }
  };

  const loadSessionHistory = async () => {
    try {
      const stored = localStorage.getItem('speech_therapy_sessions');
      if (stored) {
        setSessionHistory(JSON.parse(stored));
      }
    } catch (error) {
      console.error("Error loading history:", error);
    }
  };

  const generateExercise = async (category, difficulty) => {
    setLoading(true);
    setExerciseComplete(false);

    try {
      const prompt = `You are a certified speech-language pathologist. Generate a professional speech therapy exercise for ${category} at ${difficulty} level.

Include:
1. Clear instructions for the patient
2. The exercise content (words, sentences, or passages to practice)
3. Specific goals for this exercise
4. Tips for proper technique
5. Common mistakes to avoid

Format as JSON with: {instructions, content, goals, tips, commonMistakes}`;

      const response = await base44.integrations.Core.InvokeLLM({
        prompt: prompt,
        response_json_schema: {
          type: "object",
          properties: {
            instructions: { type: "string" },
            content: { type: "array", items: { type: "string" } },
            goals: { type: "array", items: { type: "string" } },
            tips: { type: "array", items: { type: "string" } },
            commonMistakes: { type: "array", items: { type: "string" } }
          }
        }
      });

      setCurrentExercise({
        category,
        difficulty,
        ...response,
        startTime: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error generating exercise:", error);
      alert("Failed to generate exercise. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleStartExercise = (category, difficulty) => {
    setSelectedCategory(category);
    setSelectedDifficulty(difficulty);
    generateExercise(category.id, difficulty);
  };

  const speakText = (text) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.8; // Slower for clarity
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  const completeExercise = async () => {
    setExerciseComplete(true);
    
    // Save session to history
    const session = {
      date: new Date().toISOString(),
      category: selectedCategory.id,
      difficulty: selectedDifficulty,
      duration: Math.round((Date.now() - new Date(currentExercise.startTime).getTime()) / 1000 / 60)
    };

    const updatedHistory = [...sessionHistory, session].slice(-20); // Keep last 20
    setSessionHistory(updatedHistory);
    localStorage.setItem('speech_therapy_sessions', JSON.stringify(updatedHistory));

    // Update progress
    const user = await base44.auth.me();
    const progressKey = `speech_therapy_progress_${user.email}`;
    const currentProgress = progressData || { totalSessions: 0, categoriesCompleted: {} };
    
    currentProgress.totalSessions += 1;
    currentProgress.categoriesCompleted[selectedCategory.id] = 
      (currentProgress.categoriesCompleted[selectedCategory.id] || 0) + 1;
    
    setProgressData(currentProgress);
    localStorage.setItem(progressKey, JSON.stringify(currentProgress));
  };

  const resetExercise = () => {
    setCurrentExercise(null);
    setSelectedCategory(null);
    setExerciseComplete(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-lg">Generating your personalized exercise...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const cardStyle = {
    background: 'rgba(15,23,42,0.95)',
    border: '1px solid rgba(212,175,55,0.2)',
    borderRadius: '0.75rem',
    marginBottom: '1.5rem',
    overflow: 'hidden'
  };
  const cardHeaderStyle = { padding: '1rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.07)' };
  const cardBodyStyle = { padding: '1.25rem 1.5rem' };
  const headingStyle = { color: 'rgb(212,175,55)', fontWeight: 700, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' };
  const textStyle = { color: 'rgba(255,255,255,0.9)', lineHeight: 1.6 };

  if (currentExercise) {
    return (
      <div className="min-h-screen p-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold soro-gold-text mb-2">
                {selectedCategory.title}
              </h1>
              <Badge className="bg-blue-600">{selectedDifficulty}</Badge>
            </div>
            <Button onClick={resetExercise} variant="outline">
              <RotateCcw className="w-4 h-4 mr-2" />
              New Exercise
            </Button>
          </div>

          {/* Exercise Complete Alert */}
          {exerciseComplete && (
            <Alert className="mb-6 border-green-500 bg-green-50">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <AlertDescription className="text-green-800">
                <strong>Excellent work!</strong> You've completed this exercise. Practice daily for best results.
              </AlertDescription>
            </Alert>
          )}

          {/* Instructions */}
          <div style={cardStyle}>
            <div style={cardHeaderStyle}><span style={headingStyle}><BookOpen className="w-5 h-5" /> Instructions</span></div>
            <div style={cardBodyStyle}><p style={{ ...textStyle, fontSize: '1.05rem' }}>{currentExercise.instructions}</p></div>
          </div>

          {/* Exercise Content */}
          <div style={cardStyle}>
            <div style={cardHeaderStyle}><span style={headingStyle}><Target className="w-5 h-5" /> Practice Material</span></div>
            <div style={cardBodyStyle}>
              <div className="space-y-3">
                {currentExercise.content.map((item, index) => (
                  <div key={index} style={{ background: 'rgba(37,99,235,0.15)', border: '1px solid rgba(37,99,235,0.4)', borderRadius: '0.5rem', padding: '0.75rem 1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <p style={{ color: 'white', fontSize: '1.1rem', fontWeight: 500 }}>{item}</p>
                    <Button onClick={() => speakText(item)} variant="outline" size="sm" className="ml-4 flex-shrink-0">
                      <Volume2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Goals */}
          <div style={cardStyle}>
            <div style={cardHeaderStyle}><span style={headingStyle}><CheckCircle2 className="w-5 h-5" /> Exercise Goals</span></div>
            <div style={cardBodyStyle}>
              <ul className="space-y-2">
                {currentExercise.goals.map((goal, index) => (
                  <li key={index} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <CheckCircle2 style={{ color: 'rgb(74,222,128)', flexShrink: 0, marginTop: '2px', width: 18, height: 18 }} />
                    <span style={textStyle}>{goal}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Tips */}
          <div style={cardStyle}>
            <div style={cardHeaderStyle}><span style={headingStyle}><TrendingUp className="w-5 h-5" /> Professional Tips</span></div>
            <div style={cardBodyStyle}>
              <ul className="space-y-2">
                {currentExercise.tips.map((tip, index) => (
                  <li key={index} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <CheckCircle2 style={{ color: 'rgb(96,165,250)', flexShrink: 0, marginTop: '2px', width: 18, height: 18 }} />
                    <span style={textStyle}>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Common Mistakes */}
          <div style={cardStyle}>
            <div style={cardHeaderStyle}><span style={headingStyle}><XCircle className="w-5 h-5" /> Common Mistakes to Avoid</span></div>
            <div style={cardBodyStyle}>
              <ul className="space-y-2">
                {currentExercise.commonMistakes.map((mistake, index) => (
                  <li key={index} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <XCircle style={{ color: 'rgb(248,113,113)', flexShrink: 0, marginTop: '2px', width: 18, height: 18 }} />
                    <span style={textStyle}>{mistake}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4">
            {!exerciseComplete && (
              <Button onClick={completeExercise} className="flex-1 soro-btn-blue text-lg py-6">
                <CheckCircle2 className="w-5 h-5 mr-2" />
                Mark as Complete
              </Button>
            )}
            <Button onClick={resetExercise} variant="outline" className="flex-1 text-lg py-6">
              <RotateCcw className="w-4 h-4 mr-2" />
              Try Different Exercise
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold soro-gold-text mb-3">
            Speech Therapy Program
          </h1>
          <p className="text-xl text-gray-300">
            Professional exercises for stroke recovery, aphasia, and speech improvement
          </p>
        </div>

        {/* Progress Overview */}
        {progressData && progressData.totalSessions > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5" />
                Your Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
                  <div className="text-3xl font-bold text-blue-600 mb-1">
                    {progressData.totalSessions}
                  </div>
                  <div className="text-sm text-gray-600">Total Sessions</div>
                </div>
                <div className="p-4 bg-green-50 rounded-lg border-2 border-green-200">
                  <div className="text-3xl font-bold text-green-600 mb-1">
                    {Object.keys(progressData.categoriesCompleted).length}
                  </div>
                  <div className="text-sm text-gray-600">Categories Practiced</div>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg border-2 border-purple-200">
                  <div className="text-3xl font-bold text-purple-600 mb-1">
                    {sessionHistory.length > 0 ? sessionHistory[sessionHistory.length - 1].duration : 0} min
                  </div>
                  <div className="text-sm text-gray-600">Last Session Duration</div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Exercise Categories */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-4 soro-gold-text">Choose Your Exercise</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {EXERCISE_CATEGORIES.map((category) => {
              const Icon = category.icon;
              return (
                <Card key={category.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-3">
                      <div className="p-3 bg-blue-100 rounded-lg">
                        <Icon className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <div>{category.title}</div>
                        <p className="text-sm font-normal text-gray-400 mt-1">
                          {category.description}
                        </p>
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm font-semibold mb-3">Select Difficulty:</p>
                      <div className="flex gap-2">
                        {category.difficulty.map((diff) => (
                          <Button
                            key={diff}
                            onClick={() => handleStartExercise(category, diff)}
                            className="flex-1 soro-btn-blue"
                          >
                            {diff.charAt(0).toUpperCase() + diff.slice(1)}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Recent Sessions */}
        {sessionHistory.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Recent Sessions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {sessionHistory.slice(-5).reverse().map((session, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Badge>{session.category.replace('_', ' ')}</Badge>
                      <span className="text-sm text-gray-600">
                        {new Date(session.date).toLocaleDateString()} at{' '}
                        {new Date(session.date).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{session.difficulty}</Badge>
                      <span className="text-sm font-semibold">{session.duration} min</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Professional Note */}
        <Alert className="mt-8 border-amber-500 bg-amber-50">
          <AlertDescription className="text-amber-800">
            <strong>Professional Guidance:</strong> These exercises are designed by speech therapy principles. 
            For best results, practice 15-20 minutes daily. Consistency is key to improvement. 
            Always consult with a licensed speech-language pathologist for personalized treatment plans.
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}