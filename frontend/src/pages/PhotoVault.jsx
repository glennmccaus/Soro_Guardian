import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Camera, Upload, Search, FileText, Pill, AlertCircle, CheckCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function PhotoVault() {
  const [vaultEntries, setVaultEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  useEffect(() => {
    loadVaultEntries();
  }, []);

  const loadVaultEntries = async () => {
    setLoading(true);
    try {
      const entries = await base44.entities.SecureDocument.list('-created_date', 100);
      setVaultEntries(entries);
    } catch (error) {
      console.error('Error loading vault:', error);
    }
    setLoading(false);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setProcessing(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await fetch('/api/functions/processPhotoToVault', {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (!data.success) {
        setResult({
          success: false,
          error: data.error,
          message: data.message
        });
      } else {
        setResult(data);
        await loadVaultEntries();
      }
    } catch (error) {
      setResult({
        success: false,
        error: 'PROCESSING_FAILED',
        message: error.message
      });
    }

    setProcessing(false);
  };

  const categories = ['all', 'Medications', 'Lab Results', 'Doctor Visits', 'Hospital Records', 'Bills & Insurance', 'Other'];

  const filteredEntries = vaultEntries.filter(entry => {
    const matchesCategory = selectedCategory === 'all' || entry.category === selectedCategory;
    const matchesSearch = !searchQuery || 
      JSON.stringify(entry.extracted_data).toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.document_type.includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">📸 Photo Vault</h1>
        <p className="text-gray-600">
          Take a photo of any medical document - AI extracts and organizes everything automatically
        </p>
      </div>

      {/* Upload Section */}
      <Card className="mb-8 bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="w-6 h-6 text-blue-600" />
            Upload Medical Document
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-blue-300 rounded-lg bg-white">
            <Upload className="w-16 h-16 text-blue-400 mb-4" />
            <p className="text-lg font-semibold mb-2">Take or Upload Photo</p>
            <p className="text-sm text-gray-600 mb-4 text-center">
              Prescription • Medicine Bottle • Lab Results • Doctor Notes
            </p>
            
            <label className="cursor-pointer">
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <Button className="bg-blue-600 hover:bg-blue-700" disabled={processing}>
                {processing ? (
                  <>Processing...</>
                ) : (
                  <>
                    <Camera className="w-4 h-4 mr-2" />
                    Take/Upload Photo
                  </>
                )}
              </Button>
            </label>

            {processing && (
              <div className="mt-4 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                <p className="text-sm text-gray-600">AI extracting data from image...</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Result */}
      {result && (
        <Alert className={result.success ? 'bg-green-50 border-green-300 mb-8' : 'bg-red-50 border-red-300 mb-8'}>
          {result.success ? (
            <CheckCircle className="h-5 w-5 text-green-600" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-600" />
          )}
          <AlertDescription>
            {result.success ? (
              <div>
                <p className="font-bold text-green-900 mb-2">✅ Document Processed Successfully!</p>
                <p className="text-sm text-green-800">
                  Type: {result.document_type} • {result.medications_detected?.length || 0} medications detected
                  {result.new_medications?.length > 0 && ` • ${result.new_medications.length} new medications added`}
                  {result.carers_alerted && ' • Carers alerted'}
                </p>
              </div>
            ) : (
              <div>
                <p className="font-bold text-red-900 mb-1">❌ {result.error}</p>
                <p className="text-sm text-red-800">{result.message}</p>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Search & Filter */}
      <div className="mb-6 flex gap-4 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <Input
            placeholder="Search vault..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {categories.map(cat => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? 'default' : 'outline'}
              onClick={() => setSelectedCategory(cat)}
              size="sm"
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {/* Vault Entries */}
      {loading ? (
        <p className="text-center text-gray-600">Loading vault...</p>
      ) : filteredEntries.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <FileText className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <p className="text-gray-600">No documents yet. Upload your first medical document!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredEntries.map(entry => (
            <Card key={entry.id} className="border-l-4 border-l-blue-500">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {entry.category === 'Medications' && <Pill className="w-5 h-5" />}
                      {entry.document_name}
                    </CardTitle>
                    <div className="flex gap-2 mt-2">
                      <Badge>{entry.document_type}</Badge>
                      <Badge variant="outline">{entry.category}</Badge>
                      {entry.extracted_data?.date && (
                        <Badge variant="outline">{entry.extracted_data.date}</Badge>
                      )}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  {entry.extracted_data?.patient_name && (
                    <p><strong>Patient:</strong> {entry.extracted_data.patient_name}</p>
                  )}
                  {entry.extracted_data?.doctor_name && (
                    <p><strong>Doctor:</strong> {entry.extracted_data.doctor_name}</p>
                  )}
                  {entry.extracted_data?.medications && (
                    <div>
                      <p className="font-semibold mb-1">Medications:</p>
                      <ul className="ml-4 space-y-1">
                        {entry.extracted_data.medications.map((med, idx) => (
                          <li key={idx}>
                            {med.name} - {med.dosage} ({med.frequency})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {entry.side_effects && entry.side_effects.length > 0 && (
                    <p className="text-blue-600">
                      ℹ️ Side effects available for {entry.side_effects.length} medication(s)
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}