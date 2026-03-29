import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Globe, Check } from "lucide-react";

const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', flag: '🇬🇷' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', flag: '🇨🇳' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', rtl: true },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
];

export default function LanguageSettings() {
  const [currentLanguage, setCurrentLanguage] = useState('en');

  useEffect(() => {
    // Load saved language preference
    const saved = localStorage.getItem('soroLanguage');
    if (saved) {
      setCurrentLanguage(saved);
      applyLanguage(saved);
    }
  }, []);

  const applyLanguage = (code) => {
    const lang = SUPPORTED_LANGUAGES.find(l => l.code === code);
    
    // Set HTML dir attribute for RTL languages
    document.documentElement.dir = lang?.rtl ? 'rtl' : 'ltr';
    document.documentElement.lang = code;
    
    // Save preference
    localStorage.setItem('soroLanguage', code);
  };

  const handleLanguageChange = (code) => {
    setCurrentLanguage(code);
    applyLanguage(code);
    
    // Reload page to apply translations
    window.location.reload();
  };

  const currentLang = SUPPORTED_LANGUAGES.find(l => l.code === currentLanguage);

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold soro-gold-text mb-2">
            <Globe className="w-8 h-8 inline mr-3" />
            Language / Γλώσσα / Lingua
          </h1>
          <p className="text-base md:text-lg text-gray-400">
            Choose your preferred language
          </p>
        </div>

        {/* Current Language */}
        <Card className="soro-card shadow-lg border-2 border-blue-300">
          <CardContent className="p-6 text-center">
            <p className="text-lg text-gray-400 mb-2">Current Language</p>
            <div className="text-5xl mb-3">{currentLang?.flag}</div>
            <p className="text-2xl font-bold text-white">{currentLang?.nativeName}</p>
            <Badge className="mt-3 bg-green-600 text-white">Active</Badge>
          </CardContent>
        </Card>

        {/* Language Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <Card 
              key={lang.code}
              className={`soro-card shadow-lg cursor-pointer transition-all duration-300 hover:scale-105 ${
                currentLanguage === lang.code ? 'border-4 border-green-500' : 'border-2 border-gray-600'
              }`}
              onClick={() => handleLanguageChange(lang.code)}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span className="text-5xl">{lang.flag}</span>
                    <div className={lang.rtl ? 'text-right' : 'text-left'}>
                      <p className="text-xl font-bold text-white">{lang.nativeName}</p>
                      <p className="text-sm text-gray-400">{lang.name}</p>
                    </div>
                  </div>
                  {currentLanguage === lang.code && (
                    <Check className="w-8 h-8 text-green-500" />
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Info Card */}
        <Card className="soro-card shadow-lg bg-blue-50 border-2 border-blue-300">
          <CardContent className="p-6">
            <h3 className="font-bold text-blue-900 text-lg mb-3">
              🌍 About Multi-Language Support
            </h3>
            <ul className="space-y-2 text-blue-800">
              <li>• <strong>Automatic Layout:</strong> RTL support for Arabic and other RTL languages</li>
              <li>• <strong>Full Translation:</strong> All UI elements translated to your language</li>
              <li>• <strong>Emergency Ready:</strong> Emergency features work in any language</li>
              <li>• <strong>Voice Commands:</strong> Works in English across all languages</li>
              <li>• <strong>Easy Switching:</strong> Change language anytime from settings</li>
            </ul>
          </CardContent>
        </Card>

        {/* Note about translations */}
        <Card className="soro-card shadow-lg border-2 border-orange-300">
          <CardContent className="p-4">
            <p className="text-sm text-white text-center">
              ⚠️ <strong>Note:</strong> This is a language interface demo. Full translations require additional setup.
              Emergency features (000 calls, QR codes) work in all languages.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}