import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Database, FileJson, FileSpreadsheet, Clock, Shield } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function BackupCenter() {
  const [loading, setLoading] = useState(false);
  const [lastBackup, setLastBackup] = useState(localStorage.getItem('last_backup_date'));

  const downloadBackup = async (format = 'json', includeDocuments = false) => {
    setLoading(true);
    try {
      const { data } = await base44.functions.invoke('backupManager', {
        format,
        includeDocuments
      });

      // Create blob and download
      const blob = new Blob([format === 'json' ? JSON.stringify(data, null, 2) : data], {
        type: format === 'json' ? 'application/json' : 'text/csv'
      });
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `soro-backup-${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      localStorage.setItem('last_backup_date', new Date().toISOString());
      setLastBackup(new Date().toISOString());
      
      alert('✅ Backup downloaded successfully!');
    } catch (error) {
      console.error('Backup error:', error);
      alert('❌ Backup failed: ' + error.message);
    }
    setLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold soro-gold-text mb-2">🗄️ Backup Center</h1>
        <p className="text-gray-400">Download your complete health records for safekeeping</p>
      </div>

      <Alert className="mb-6 bg-blue-500/10 border-blue-500/30">
        <Shield className="h-4 w-4 text-blue-400" />
        <AlertDescription>
          <strong>Regular backups are critical for medical safety.</strong> Keep copies of your health data 
          in multiple locations (USB drive, cloud storage, printed copy) in case of emergency or system failure.
        </AlertDescription>
      </Alert>

      {lastBackup && (
        <Alert className="mb-6 bg-green-500/10 border-green-500/30">
          <Clock className="h-4 w-4 text-green-400" />
          <AlertDescription>
            Last backup: {new Date(lastBackup).toLocaleString()}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <Card className="soro-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileJson className="w-5 h-5 text-blue-400" />
              Full JSON Backup
            </CardTitle>
            <CardDescription>
              Complete health record in structured format
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-400">
              Includes: Profile, medications, appointments, vitals, contacts, doctors, pharmacies, 
              device data, and event history
            </p>
            <div className="flex gap-2">
              <Button 
                onClick={() => downloadBackup('json', false)}
                disabled={loading}
                className="soro-btn-blue flex-1"
              >
                <Download className="w-4 h-4 mr-2" />
                Download (No Files)
              </Button>
              <Button 
                onClick={() => downloadBackup('json', true)}
                disabled={loading}
                className="soro-btn-blue flex-1"
              >
                <Download className="w-4 h-4 mr-2" />
                Include Documents
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="soro-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-green-400" />
              Medication CSV
            </CardTitle>
            <CardDescription>
              Simple spreadsheet of medications
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-gray-400">
              Portable CSV file of all medications. Easy to share with doctors, pharmacies, 
              or import into other systems.
            </p>
            <Button 
              onClick={() => downloadBackup('csv')}
              disabled={loading}
              className="soro-btn-blue w-full"
            >
              <Download className="w-4 h-4 mr-2" />
              Download CSV
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="soro-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5 text-purple-400" />
            Backup Best Practices
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-gray-300">
            <li className="flex items-start gap-2">
              <span className="text-green-400">✓</span>
              <span><strong>Weekly backups:</strong> Download your data at least once per week</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400">✓</span>
              <span><strong>Multiple locations:</strong> Keep copies on USB drive, cloud storage (Dropbox/Google Drive), and printed</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400">✓</span>
              <span><strong>Before appointments:</strong> Always download before doctor visits</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400">✓</span>
              <span><strong>After medication changes:</strong> Backup whenever medications are added/changed</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-400">✓</span>
              <span><strong>Emergency ready:</strong> Keep one printed copy in your wallet or emergency kit</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-yellow-400">⚠️</span>
              <span><strong>Security:</strong> Backups contain sensitive data. Encrypt files or store in secure locations only</span>
            </li>
          </ul>
        </CardContent>
      </Card>

      <Alert className="mt-6 bg-gray-800/50 border-gray-700">
        <AlertDescription className="text-sm text-gray-400">
          💡 <strong>Pro tip:</strong> Set a weekly reminder to download backups. 
          In an emergency, having offline copies of your medical data could save your life.
        </AlertDescription>
      </Alert>
    </div>
  );
}