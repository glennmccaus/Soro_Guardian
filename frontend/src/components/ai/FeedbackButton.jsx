import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Flag, CheckCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";

/**
 * User Feedback Button - Allows users to flag concerning AI responses
 */
export default function FeedbackButton({ message, messageIndex }) {
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!feedbackText.trim()) return;

    setSubmitting(true);
    try {
      await base44.entities.AIUsageLog.create({
        user_email: (await base44.auth.me()).email,
        query_type: 'user_feedback',
        severity: 'high',
        flagged_by_user: true,
        feedback_text: feedbackText,
        flagged_response: message.content,
        message_index: messageIndex,
        timestamp: new Date().toISOString()
      });

      setSubmitted(true);
      setTimeout(() => {
        setShowFeedback(false);
        setSubmitted(false);
        setFeedbackText('');
      }, 2000);
    } catch (error) {
      console.error('Error submitting feedback:', error);
    }
    setSubmitting(false);
  };

  if (message.role !== 'assistant') return null;

  return (
    <div className="mt-2">
      {!showFeedback ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowFeedback(true)}
          className="text-xs text-gray-400 hover:text-red-500"
        >
          <Flag className="w-3 h-3 mr-1" />
          Flag this response
        </Button>
      ) : submitted ? (
        <Alert className="bg-green-50 border-green-200">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-900 text-sm">
            Thank you! Your feedback helps keep SORO safe.
          </AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-2 p-3 bg-orange-50 border border-orange-200 rounded-lg">
          <p className="text-sm font-medium text-orange-900">
            What's concerning about this response?
          </p>
          <Textarea
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="E.g., 'Gave medical advice' or 'Didn't escalate emergency'"
            className="text-sm"
            rows={3}
          />
          <div className="flex gap-2">
            <Button
              onClick={handleSubmit}
              disabled={!feedbackText.trim() || submitting}
              className="bg-orange-600 hover:bg-orange-700"
              size="sm"
            >
              Submit Feedback
            </Button>
            <Button
              onClick={() => setShowFeedback(false)}
              variant="outline"
              size="sm"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}