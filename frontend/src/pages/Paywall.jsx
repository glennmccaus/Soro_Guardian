import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Heart, Shield, Activity, CheckCircle, Loader2 } from 'lucide-react';

export default function Paywall({ onSubscribed }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubscribe = async () => {
    // Block if running in an iframe (checkout won't work)
    if (window.self !== window.top) {
      alert('To complete your subscription, please open the app in a full browser tab.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await base44.functions.invoke('stripeCheckout', {
        return_url: window.location.href,
      });
      if (res.data?.url) {
        window.location.href = res.data.url;
      } else {
        setError('Could not start checkout. Please try again.');
      }
    } catch (e) {
      setError('Something went wrong. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6"
      style={{ background: 'rgb(10,14,39)' }}>
      <div className="max-w-md w-full text-center space-y-8">

        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <img
            src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/696231995c22aa3ee7201cd6/2f1e76769_image_1761431001353.jpg"
            alt="SORO Guardian"
            className="w-24 h-24 rounded-full object-cover"
            style={{ border: '3px solid rgb(212,175,55)', boxShadow: '0 0 30px rgba(212,175,55,0.4)' }}
          />
          <h1 className="text-3xl font-bold" style={{ color: 'rgb(212,175,55)' }}>SORO Guardian</h1>
          <p className="text-gray-300 text-sm font-medium max-w-sm leading-relaxed">
            A personal safety and wellness platform powered by intelligent AI monitoring. SORO continuously tracks your vitals, medications, and activity — detecting emergencies in real time and keeping you safe, supported, and informed 24/7.
          </p>
        </div>

        {/* Price card */}
        <div className="rounded-2xl p-6 space-y-4"
          style={{ background: 'rgba(15,23,42,0.95)', border: '2px solid rgba(212,175,55,0.3)' }}>
          <div>
            <span className="text-4xl font-bold text-white">$29.99</span>
            <span className="text-gray-400 ml-2">USD / month</span>
          </div>
          <p className="text-gray-400 text-sm">Full access — cancel any time</p>

          <ul className="text-left space-y-3 pt-2">
            {[
              { icon: Activity,    text: 'Continuous health and safety monitoring' },
              { icon: Shield,      text: 'Real-time emergency detection and alerts' },
              { icon: Heart,       text: 'Automated family notifications' },
              { icon: CheckCircle, text: 'Secure storage of health records and wellness data' },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <Icon className="w-5 h-5 flex-shrink-0" style={{ color: 'rgb(212,175,55)' }} />
                <span className="text-gray-300 text-sm">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        {error && (
          <p className="text-red-400 text-sm">{error}</p>
        )}

        <button
          onClick={handleSubscribe}
          disabled={loading}
          className="w-full py-4 rounded-xl font-bold text-lg transition-all"
          style={{
            background: loading ? 'rgba(212,175,55,0.3)' : 'rgb(212,175,55)',
            color: 'rgb(10,14,39)',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin" /> Opening checkout…
            </span>
          ) : 'Subscribe Now'}
        </button>

        <p className="text-xs text-gray-600">
          Payments processed securely by Stripe. By subscribing you agree to our terms of service.
        </p>
      </div>
    </div>
  );
}