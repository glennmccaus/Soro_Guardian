import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { QrCode, Download, Share, RefreshCw } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { createPageUrl } from '@/utils';

export default function EmergencyQRCode({ profile }) {
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(true);

  const generateQRCode = useCallback(async () => {
    if (!profile) return;

    setIsGenerating(true);

    try {
      const currentUser = await base44.auth.me();
      const publicProfileRecords = await base44.entities.UserPublicProfile.filter({ user_email: currentUser.email });

      if (publicProfileRecords.length > 0) {
        const publicId = publicProfileRecords[0].public_id;
        const emergencyUrl = window.location.origin + createPageUrl(`EmergencyProfile?id=${publicId}`);
        const encodedUrl = encodeURIComponent(emergencyUrl);
        setQrCodeUrl(`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodedUrl}`);
      } else {
        setQrCodeUrl(''); // No public profile found yet
      }
    } catch (error) {
      console.error("Error generating QR code URL:", error);
    }

    setIsGenerating(false);
  }, [profile]);

  useEffect(() => {
    generateQRCode();
  }, [generateQRCode]);

  const downloadQRCode = () => {
    if (!qrCodeUrl) return;
    
    // Use fetch to get the image as a blob to bypass CORS issues with direct download
    fetch(qrCodeUrl)
      .then(response => response.blob())
      .then(blob => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'Soro-Emergency-QR-Code.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      });
  };

  if (!profile) {
    return (
      <Card className="soro-card shadow-lg">
        <CardContent className="p-8 text-center">
          <QrCode className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p className="text-gray-600">Complete your medical profile to generate your emergency QR code.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="soro-card shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-blue-600" />
                Emergency QR Code
            </div>
            <Button variant="ghost" size="icon" onClick={generateQRCode} disabled={isGenerating}>
                <RefreshCw className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
            </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-center">
          {isGenerating ? (
            <div className="w-48 h-48 bg-gray-100 rounded-lg flex items-center justify-center">
              <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full"></div>
            </div>
          ) : qrCodeUrl ? (
            <div className="w-48 h-48 bg-white rounded-lg shadow-inner p-2">
                <img 
                  src={qrCodeUrl} 
                  alt="Emergency QR Code" 
                  className="w-full h-full object-contain"
                />
            </div>
          ) : (
             <div className="w-48 h-48 bg-gray-100 rounded-lg flex flex-col items-center justify-center p-4 text-center">
                <p className="text-sm text-gray-600">Could not generate QR code. Please save your medical profile first and then refresh.</p>
            </div>
          )}
        </div>

        <div className="text-center space-y-2">
          <p className="text-sm text-gray-600">
            First responders can scan this code for instant, password-free access to your critical medical information.
          </p>
        </div>

        <div className="flex gap-2">
          <Button 
            variant="outline" 
            className="flex-1" 
            onClick={downloadQRCode}
            disabled={!qrCodeUrl || isGenerating}
          >
            <Download className="w-4 h-4 mr-2" />
            Download
          </Button>
          <Button 
            variant="outline" 
            className="flex-1"
            onClick={() => {
              if (navigator.share && qrCodeUrl) {
                navigator.share({
                  title: 'Emergency Medical QR Code',
                  text: 'Here is my Soro Medical Core emergency QR code for first responders.'
                });
              }
            }}
            disabled={!qrCodeUrl || isGenerating}
          >
            <Share className="w-4 h-4 mr-2" />
            Share
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}