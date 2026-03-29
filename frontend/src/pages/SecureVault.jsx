
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Shield,
  Upload,
  Eye,
  Trash2,
  Download,
  Lock,
  Unlock,
  FileText,
  AlertTriangle,
  CheckCircle,
  Loader2,
  Search,
  Filter,
  Calendar,
  User,
  CreditCard,
  FileCheck,
  Home,
  Heart,
  Briefcase,
  Sparkles,
  Brain,
  ChevronDown,
  ChevronUp,
  RefreshCw
} from "lucide-react";
import { format, isValid, parseISO } from "date-fns";

export default function SecureVault() {
  const [documents, setDocuments] = useState([]);
  const [filteredDocuments, setFilteredDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uploadingFile, setUploadingFile] = useState(null);
  const [uploadStatus, setUploadStatus] = useState('idle'); // idle, uploading, analyzing, success, error
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewingDocument, setViewingDocument] = useState(null);
  const [signedUrl, setSignedUrl] = useState(null);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [expandedSummaries, setExpandedSummaries] = useState({});

  const [documentDetails, setDocumentDetails] = useState({
    document_name: '',
    document_category: 'medical',
    document_type: 'other',
    issue_date: '',
    expiry_date: '',
    document_number: '',
    issuing_authority: '',
    notes: '',
    is_emergency_accessible: false
  });

  useEffect(() => {
    loadDocuments();
  }, []);

  useEffect(() => {
    filterDocuments();
  }, [documents, selectedCategory, searchQuery]);

  const loadDocuments = async () => {
    setIsLoading(true);
    try {
      const docs = await base44.entities.SecureDocument.list('-created_date');
      setDocuments(docs);
    } catch (error) {
      console.error("Error loading documents:", error);
    }
    setIsLoading(false);
  };

  const filterDocuments = () => {
    let filtered = documents;

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(doc => doc.document_category === selectedCategory);
    }

    if (searchQuery) {
      filtered = filtered.filter(doc =>
        doc.document_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.document_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.notes?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.ai_summary?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredDocuments(filtered);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadingFile(file);
      setDocumentDetails(prev => ({
        ...prev,
        document_name: file.name.split('.').slice(0, -1).join('.')
      }));
      setUploadStatus('idle');
    }
  };

  const generateAISummaryContent = async (fileUrl, documentType, documentCategory, documentName, documentNumber, issuingAuthority) => {
    try {
      const prompt = `You are analyzing a ${documentType} document in the ${documentCategory} category. 
          
Document name: ${documentName}
${documentNumber ? `Document number: ${documentNumber}` : ''}
${issuingAuthority ? `Issuing authority: ${issuingAuthority}` : ''}

Analyze this document and provide:

1. A clear, concise 2-3 sentence summary of what this document contains
2. List 3-5 key points or important information from the document
3. Any critical dates, numbers, policy details, or action items
4. Important terms, conditions, or coverage details (for insurance/legal docs)
5. Key contact information or reference numbers

Be specific and extract actual information from the document.

Format your response as JSON:
{
  "summary": "Brief summary here",
  "key_points": ["point 1", "point 2", "point 3", "point 4", "point 5"]
}`;

      const extractResult = await base44.integrations.Core.InvokeLLM({
        prompt: prompt,
        file_urls: [fileUrl],
        response_json_schema: {
          type: "object",
          properties: {
            summary: { type: "string" },
            key_points: { type: "array", items: { type: "string" } }
          }
        }
      });

      return extractResult;

    } catch (error) {
      console.error("Error generating AI summary:", error);
      return {
        summary: "AI summary unavailable for this document. Document uploaded successfully.",
        key_points: []
      };
    }
  };

  const regenerateSummary = async (doc) => {
    setGeneratingSummary(true);
    try {
      // Create signed URL to access the file
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
        file_uri: doc.file_uri,
        expires_in: 300 // 5 minutes
      });

      const summaryResult = await generateAISummaryContent(
        signed_url,
        doc.document_type,
        doc.document_category,
        doc.document_name,
        doc.document_number,
        doc.issuing_authority
      );

      // Update document with AI summary
      await base44.entities.SecureDocument.update(doc.id, {
        ai_summary: summaryResult.summary,
        ai_key_points: summaryResult.key_points,
        ai_summary_generated_at: new Date().toISOString()
      });

      loadDocuments();
      alert('✨ AI summary generated successfully!');
    } catch (error) {
      console.error("Error regenerating summary:", error);
      alert("Failed to generate summary. Please try again.");
    }
    setGeneratingSummary(false);
  };

  const handleUpload = async () => {
    if (!uploadingFile || !documentDetails.document_name) {
      alert("Please select a file and provide a name.");
      return;
    }

    setUploadStatus('uploading');

    try {
      // Upload to PRIVATE storage
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({
        file: uploadingFile
      });

      if (!file_uri) throw new Error("File upload failed.");

      // Generate temporary URL for AI analysis
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
        file_uri,
        expires_in: 300
      });

      // Generate AI summary (in background, don't wait)
      let aiSummary = '';
      let aiKeyPoints = [];
      let aiSummaryGeneratedAt = null;

      // Only attempt AI analysis for certain file types
      const fileType = uploadingFile.type;
      if (fileType.startsWith('image/') || fileType === 'application/pdf' || fileType.startsWith('text/')) {
        setUploadStatus('analyzing');
        try {
          const summaryResult = await generateAISummaryContent(
            signed_url,
            documentDetails.document_type,
            documentDetails.document_category,
            documentDetails.document_name,
            documentDetails.document_number,
            documentDetails.issuing_authority
          );
          aiSummary = summaryResult.summary || '';
          aiKeyPoints = summaryResult.key_points || [];
          aiSummaryGeneratedAt = aiSummary ? new Date().toISOString() : null;
        } catch (e) {
          console.log("AI summary failed, continuing without it:", e);
          aiSummary = "AI summary generation failed for this document.";
        }
      } else {
        aiSummary = `This is a ${documentDetails.document_type} document. Upload complete. For detailed analysis, please view the document.`;
        aiKeyPoints = ["Document uploaded successfully", "View document for full details"];
        aiSummaryGeneratedAt = new Date().toISOString();
      }

      // Log the access
      const currentUser = await base44.auth.me();
      const accessLog = [{
        accessed_at: new Date().toISOString(),
        accessed_by: currentUser.email,
        access_type: 'upload',
        ip_address: 'web'
      }];

      // Save document metadata
      await base44.entities.SecureDocument.create({
        ...documentDetails,
        file_uri,
        file_size_bytes: uploadingFile.size,
        file_type: uploadingFile.type,
        access_log: accessLog,
        ai_summary: aiSummary,
        ai_key_points: aiKeyPoints,
        ai_summary_generated_at: aiSummaryGeneratedAt
      });

      setUploadStatus('success');
      resetUploadState();
      loadDocuments();

    } catch (error) {
      console.error("Upload failed:", error);
      setUploadStatus('error');
      alert("Upload failed: " + error.message);
    }
  };

  const resetUploadState = () => {
    setUploadingFile(null);
    setDocumentDetails({
      document_name: '',
      document_category: 'medical',
      document_type: 'other',
      issue_date: '',
      expiry_date: '',
      document_number: '',
      issuing_authority: '',
      notes: '',
      is_emergency_accessible: false
    });
    setTimeout(() => setUploadStatus('idle'), 3000);
  };

  const handleViewDocument = async (doc) => {
    try {
      setViewingDocument(doc);

      // Create temporary signed URL (expires in 5 minutes)
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
        file_uri: doc.file_uri,
        expires_in: 300 // 5 minutes
      });

      setSignedUrl(signed_url);

      // Log the access
      const currentUser = await base44.auth.me();
      const updatedAccessLog = [
        ...(doc.access_log || []),
        {
          accessed_at: new Date().toISOString(),
          accessed_by: currentUser.email,
          access_type: 'view',
          ip_address: 'web'
        }
      ];

      await base44.entities.SecureDocument.update(doc.id, {
        access_log: updatedAccessLog
      });

      // Open in new tab
      window.open(signed_url, '_blank');

    } catch (error) {
      console.error("Error viewing document:", error);
      alert("Failed to view document: " + error.message);
    }
  };

  const handleDelete = async (docId) => {
    if (confirm("⚠️ DELETE PERMANENTLY? This document will be removed from secure storage and cannot be recovered.")) {
      try {
        await base44.entities.SecureDocument.delete(docId);
        loadDocuments();
      } catch (error) {
        console.error("Error deleting document:", error);
        alert("Delete failed: " + error.message);
      }
    }
  };

  const toggleSummary = (docId) => {
    setExpandedSummaries(prev => ({
      ...prev,
      [docId]: !prev[docId]
    }));
  };

  const getCategoryIcon = (category) => {
    const icons = {
      medical: Heart,
      personal_id: User,
      insurance: Shield,
      financial: Briefcase,
      legal: FileCheck,
      other: FileText
    };
    return icons[category] || FileText;
  };

  const getCategoryColor = (category) => {
    const colors = {
      medical: 'text-red-600',
      personal_id: 'text-blue-600',
      insurance: 'text-green-600',
      financial: 'text-purple-600',
      legal: 'text-orange-600',
      other: 'text-gray-600'
    };
    return colors[category] || 'text-gray-600';
  };

  const getCategoryBgColor = (category) => {
    const colors = {
      medical: 'bg-red-50 border-red-200',
      personal_id: 'bg-blue-50 border-blue-200',
      insurance: 'bg-green-50 border-green-200',
      financial: 'bg-purple-50 border-purple-200',
      legal: 'bg-orange-50 border-orange-200',
      other: 'bg-gray-50 border-gray-200'
    };
    return colors[category] || 'bg-gray-50 border-gray-200';
  };

  const formatSafeDate = (dateValue) => {
    if (!dateValue) return 'N/A';
    try {
      const date = typeof dateValue === 'string' ? parseISO(dateValue) : new Date(dateValue);
      if (isValid(date)) {
        return format(date, 'MMM d, yyyy');
      }
      return 'Invalid date';
    } catch (e) {
      return 'Invalid date';
    }
  };

  const getDocumentStats = () => {
    const stats = {
      total: documents.length,
      medical: documents.filter(d => d.document_category === 'medical').length,
      personal_id: documents.filter(d => d.document_category === 'personal_id').length,
      insurance: documents.filter(d => d.document_category === 'insurance').length,
      financial: documents.filter(d => d.document_category === 'financial').length,
      legal: documents.filter(d => d.document_category === 'legal').length,
      emergency_accessible: documents.filter(d => d.is_emergency_accessible).length
    };
    return stats;
  };

  const stats = getDocumentStats();

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Shield className="w-12 h-12 text-blue-600" />
            <h1 className="text-4xl font-bold" style={{color: 'rgb(212, 175, 55)'}}>Secure Digital Vault</h1>
          </div>
          <p className="text-white text-lg">Bank-grade security for all your important documents</p>
          <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
            <Badge className="bg-green-500 text-white">🔒 Encrypted Storage</Badge>
            <Badge className="bg-blue-500 text-white">🔐 Private Access Only</Badge>
            <Badge className="bg-purple-500 text-white">📋 Full Audit Trail</Badge>
            <Badge className="bg-pink-500 text-white">🤖 AI Summaries</Badge>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card className="soro-card">
            <CardContent className="p-4 text-center">
              <FileText className="w-8 h-8 mx-auto mb-2 text-blue-500" />
              <p className="text-2xl font-bold text-white">{stats.total}</p>
              <p className="text-sm text-gray-400">Total Docs</p>
            </CardContent>
          </Card>
          <Card className="soro-card">
            <CardContent className="p-4 text-center">
              <Heart className="w-8 h-8 mx-auto mb-2 text-red-500" />
              <p className="text-2xl font-bold text-white">{stats.medical}</p>
              <p className="text-sm text-gray-400">Medical</p>
            </CardContent>
          </Card>
          <Card className="soro-card">
            <CardContent className="p-4 text-center">
              <User className="w-8 h-8 mx-auto mb-2 text-blue-500" />
              <p className="text-2xl font-bold text-white">{stats.personal_id}</p>
              <p className="text-sm text-gray-400">Personal ID</p>
            </CardContent>
          </Card>
          <Card className="soro-card">
            <CardContent className="p-4 text-center">
              <Shield className="w-8 h-8 mx-auto mb-2 text-green-500" />
              <p className="text-2xl font-bold text-white">{stats.insurance}</p>
              <p className="text-sm text-gray-400">Insurance</p>
            </CardContent>
          </Card>
          <Card className="soro-card">
            <CardContent className="p-4 text-center">
              <Briefcase className="w-8 h-8 mx-auto mb-2 text-purple-500" />
              <p className="text-2xl font-bold text-white">{stats.financial}</p>
              <p className="text-sm text-gray-400">Financial</p>
            </CardContent>
          </Card>
          <Card className="soro-card">
            <CardContent className="p-4 text-center">
              <FileCheck className="w-8 h-8 mx-auto mb-2 text-orange-500" />
              <p className="text-2xl font-bold text-white">{stats.legal}</p>
              <p className="text-sm text-gray-400">Legal</p>
            </CardContent>
          </Card>
        </div>

        {/* Upload Section */}
        <Card className="soro-card shadow-2xl border-4 border-blue-500">
          <CardHeader className="bg-blue-900 bg-opacity-50">
            <CardTitle className="flex items-center gap-2 text-2xl" style={{color: 'rgb(212, 175, 55)'}}>
              <Upload className="w-6 h-6" />
              Upload Secure Document
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <Alert className="bg-gradient-to-r from-blue-900 to-purple-900 bg-opacity-30 border-blue-500">
              <Brain className="w-4 h-4 text-blue-400 animate-pulse" />
              <AlertDescription className="text-white">
                <strong>AI-Powered Analysis:</strong> Documents are encrypted, stored securely, AND automatically analyzed by AI to extract key information and generate summaries!
              </AlertDescription>
            </Alert>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="text-white">Document Name *</Label>
                <Input
                  value={documentDetails.document_name}
                  onChange={(e) => setDocumentDetails({...documentDetails, document_name: e.target.value})}
                  placeholder="e.g., My Passport"
                  className="bg-white"
                />
              </div>

              <div>
                <Label className="text-white">Category *</Label>
                <Select
                  value={documentDetails.document_category}
                  onValueChange={(value) => setDocumentDetails({...documentDetails, document_category: value})}
                >
                  <SelectTrigger className="bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="medical">🏥 Medical</SelectItem>
                    <SelectItem value="personal_id">🪪 Personal ID</SelectItem>
                    <SelectItem value="insurance">🛡️ Insurance</SelectItem>
                    <SelectItem value="financial">💼 Financial</SelectItem>
                    <SelectItem value="legal">⚖️ Legal</SelectItem>
                    <SelectItem value="other">📄 Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-white">Document Type *</Label>
                <Select
                  value={documentDetails.document_type}
                  onValueChange={(value) => setDocumentDetails({...documentDetails, document_type: value})}
                >
                  <SelectTrigger className="bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="passport">Passport</SelectItem>
                    <SelectItem value="drivers_license">Driver's License</SelectItem>
                    <SelectItem value="birth_certificate">Birth Certificate</SelectItem>
                    <SelectItem value="marriage_certificate">Marriage Certificate</SelectItem>
                    <SelectItem value="death_certificate">Death Certificate</SelectItem>
                    <SelectItem value="medicare_card">Medicare Card</SelectItem>
                    <SelectItem value="pension_card">Pension Card</SelectItem>
                    <SelectItem value="health_insurance">Health Insurance</SelectItem>
                    <SelectItem value="car_insurance">Car Insurance</SelectItem>
                    <SelectItem value="home_insurance">Home Insurance</SelectItem>
                    <SelectItem value="life_insurance">Life Insurance</SelectItem>
                    <SelectItem value="medical_record">Medical Record</SelectItem>
                    <SelectItem value="prescription">Prescription</SelectItem>
                    <SelectItem value="test_result">Test Result</SelectItem>
                    <SelectItem value="property_deed">Property Deed</SelectItem>
                    <SelectItem value="will">Will</SelectItem>
                    <SelectItem value="power_of_attorney">Power of Attorney</SelectItem>
                    <SelectItem value="bank_statement">Bank Statement</SelectItem>
                    <SelectItem value="tax_document">Tax Document</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-white">Document Number</Label>
                <Input
                  value={documentDetails.document_number}
                  onChange={(e) => setDocumentDetails({...documentDetails, document_number: e.target.value})}
                  placeholder="ID or reference number"
                  className="bg-white"
                />
              </div>

              <div>
                <Label className="text-white">Issue Date</Label>
                <Input
                  type="date"
                  value={documentDetails.issue_date}
                  onChange={(e) => setDocumentDetails({...documentDetails, issue_date: e.target.value})}
                  className="bg-white"
                />
              </div>

              <div>
                <Label className="text-white">Expiry Date</Label>
                <Input
                  type="date"
                  value={documentDetails.expiry_date}
                  onChange={(e) => setDocumentDetails({...documentDetails, expiry_date: e.target.value})}
                  className="bg-white"
                />
              </div>
            </div>

            <div>
              <Label className="text-white">Issuing Authority</Label>
              <Input
                value={documentDetails.issuing_authority}
                onChange={(e) => setDocumentDetails({...documentDetails, issuing_authority: e.target.value})}
                placeholder="e.g., Australian Government"
                className="bg-white"
              />
            </div>

            <div>
              <Label className="text-white">Notes</Label>
              <Textarea
                value={documentDetails.notes}
                onChange={(e) => setDocumentDetails({...documentDetails, notes: e.target.value})}
                placeholder="Additional information..."
                className="bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="emergency-access"
                checked={documentDetails.is_emergency_accessible}
                onChange={(e) => setDocumentDetails({...documentDetails, is_emergency_accessible: e.target.checked})}
                className="w-4 h-4"
              />
              <Label htmlFor="emergency-access" className="text-white cursor-pointer">
                Allow emergency access (first responders can view without login)
              </Label>
            </div>

            <div className="border-2 border-dashed border-blue-500 rounded-lg p-8 text-center bg-blue-900 bg-opacity-20">
              <input
                type="file"
                id="secure-file-upload"
                className="hidden"
                accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.txt"
                onChange={handleFileSelect}
              />
              <Button
                type="button"
                onClick={() => document.getElementById('secure-file-upload').click()}
                className="h-16 text-lg soro-btn"
              >
                <Upload className="w-6 h-6 mr-2" />
                {uploadingFile ? 'Change File' : 'Choose File to Secure'}
              </Button>
              {uploadingFile && (
                <p className="mt-4 text-lg font-semibold text-white">
                  📎 Selected: {uploadingFile.name}
                </p>
              )}
            </div>

            {uploadStatus !== 'idle' && (
              <Alert className={
                uploadStatus === 'error' ? 'border-red-500 bg-red-900 bg-opacity-30' :
                uploadStatus === 'success' ? 'border-green-500 bg-green-900 bg-opacity-30' :
                uploadStatus === 'analyzing' ? 'border-purple-500 bg-purple-900 bg-opacity-30' :
                'border-blue-500 bg-blue-900 bg-opacity-30'
              }>
                {uploadStatus === 'uploading' && <Loader2 className="w-5 h-5 animate-spin text-blue-400" />}
                {uploadStatus === 'analyzing' && <Brain className="w-5 h-5 animate-pulse text-purple-400" />}
                {uploadStatus === 'success' && <CheckCircle className="w-5 h-5 text-green-400" />}
                {uploadStatus === 'error' && <AlertTriangle className="w-5 h-5 text-red-400" />}
                <AlertDescription className="text-white font-semibold">
                  {uploadStatus === 'uploading' && 'Encrypting and uploading to secure vault...'}
                  {uploadStatus === 'analyzing' && '🤖 AI is analyzing your document and generating summary...'}
                  {uploadStatus === 'success' && '✅ Document secured successfully with AI analysis!'}
                  {uploadStatus === 'error' && '❌ Upload failed'}
                </AlertDescription>
              </Alert>
            )}

            <Button
              onClick={handleUpload}
              disabled={!uploadingFile || uploadStatus === 'uploading' || uploadStatus === 'analyzing'}
              className="w-full h-16 text-xl font-bold bg-blue-600 hover:bg-blue-700 text-white"
            >
              {uploadStatus === 'uploading' || uploadStatus === 'analyzing' ? (
                <>
                  <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                  {uploadStatus === 'uploading' ? 'Securing Document...' : 'Analyzing with AI...'}
                </>
              ) : (
                <>
                  <Sparkles className="w-6 h-6 mr-2" />
                  Upload & Analyze with AI
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Search and Filter */}
        <Card className="soro-card">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search documents and AI summaries..."
                    className="pl-10 bg-white"
                  />
                </div>
              </div>
              <div className="w-full md:w-64">
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="bg-white">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="medical">🏥 Medical</SelectItem>
                    <SelectItem value="personal_id">🪪 Personal ID</SelectItem>
                    <SelectItem value="insurance">🛡️ Insurance</SelectItem>
                    <SelectItem value="financial">💼 Financial</SelectItem>
                    <SelectItem value="legal">⚖️ Legal</SelectItem>
                    <SelectItem value="other">📄 Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Documents List */}
        <Card className="soro-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2" style={{color: 'rgb(212, 175, 55)'}}>
              <Shield className="w-6 h-6" />
              Secured Documents ({filteredDocuments.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-12">
                <Loader2 className="w-12 h-12 mx-auto mb-4 text-blue-500 animate-spin" />
                <p className="text-white">Loading secure vault...</p>
              </div>
            ) : filteredDocuments.length > 0 ? (
              <div className="space-y-4">
                {filteredDocuments.map(doc => {
                  const CategoryIcon = getCategoryIcon(doc.document_category);
                  const isExpanded = expandedSummaries[doc.id];
                  
                  return (
                    <div
                      key={doc.id}
                      className={`border-2 p-6 rounded-lg ${getCategoryBgColor(doc.document_category)}`}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-start gap-4 flex-1">
                          <div className={`p-3 rounded-lg bg-white`}>
                            <CategoryIcon className={`w-8 h-8 ${getCategoryColor(doc.document_category)}`} />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-xl font-bold text-gray-900">{doc.document_name}</h3>
                              {doc.is_emergency_accessible && (
                                <Badge className="bg-red-500 text-white text-xs">
                                  🚨 Emergency Access
                                </Badge>
                              )}
                              {doc.ai_summary && (
                                <Badge className="bg-purple-500 text-white text-xs">
                                  <Sparkles className="w-3 h-3 mr-1" />
                                  AI Analyzed
                                </Badge>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-2 mb-3">
                              <Badge variant="outline" className="capitalize">
                                {doc.document_type.replace(/_/g, ' ')}
                              </Badge>
                              {doc.document_number && (
                                <Badge variant="outline">
                                  #{doc.document_number}
                                </Badge>
                              )}
                            </div>
                            
                            {/* AI Summary Section */}
                            {doc.ai_summary && (
                              <div className="bg-gradient-to-r from-purple-100 to-blue-100 p-4 rounded-lg mb-3 border-2 border-purple-200">
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <Brain className="w-5 h-5 text-purple-600" />
                                    <h4 className="font-bold text-purple-900">AI Summary</h4>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => toggleSummary(doc.id)}
                                    className="h-6 px-2"
                                  >
                                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                  </Button>
                                </div>
                                <p className="text-sm text-gray-800 mb-2">{doc.ai_summary}</p>
                                
                                {isExpanded && doc.ai_key_points && doc.ai_key_points.length > 0 && (
                                  <div className="mt-3 pt-3 border-t border-purple-200">
                                    <p className="font-semibold text-purple-900 text-sm mb-2">Key Points:</p>
                                    <ul className="space-y-1">
                                      {doc.ai_key_points.map((point, idx) => (
                                        <li key={idx} className="text-sm text-gray-800 flex items-start gap-2">
                                          <span className="text-purple-600 font-bold">•</span>
                                          <span>{point}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                
                                <div className="flex items-center justify-between mt-3 pt-2 border-t border-purple-200">
                                  <p className="text-xs text-purple-700">
                                    Generated: {doc.ai_summary_generated_at ? formatSafeDate(doc.ai_summary_generated_at) : 'Recently'}
                                  </p>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => regenerateSummary(doc)}
                                    disabled={generatingSummary}
                                    className="h-6 text-xs text-purple-600 hover:text-purple-800"
                                  >
                                    <RefreshCw className={`w-3 h-3 mr-1 ${generatingSummary ? 'animate-spin' : ''}`} />
                                    Regenerate
                                  </Button>
                                </div>
                              </div>
                            )}
                            
                            {/* Document Details */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm text-gray-700">
                              {doc.issue_date && (
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
                                  <span>Issued: {formatSafeDate(doc.issue_date)}</span>
                                </div>
                              )}
                              {doc.expiry_date && (
                                <div className="flex items-center gap-1">
                                  <Calendar className="w-4 h-4" />
                                  <span>Expires: {formatSafeDate(doc.expiry_date)}</span>
                                </div>
                              )}
                              {doc.issuing_authority && (
                                <div className="flex items-center gap-1">
                                  <FileText className="w-4 h-4" />
                                  <span>{doc.issuing_authority}</span>
                                </div>
                              )}
                            </div>
                            {doc.notes && (
                              <p className="text-sm text-gray-600 mt-2 italic">{doc.notes}</p>
                            )}
                            {doc.access_log && doc.access_log.length > 0 && (
                              <div className="mt-3 pt-3 border-t">
                                <p className="text-xs text-gray-600">
                                  🔒 Last accessed: {formatSafeDate(doc.access_log[doc.access_log.length - 1].accessed_at)} by {doc.access_log[doc.access_log.length - 1].accessed_by}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-2">
                          {(!doc.ai_summary || doc.ai_summary === "AI summary generation failed for this document.") && (
                            <Button
                              onClick={() => regenerateSummary(doc)}
                              disabled={generatingSummary}
                              className="bg-purple-600 hover:bg-purple-700 text-white"
                              size="sm"
                            >
                              <Sparkles className="w-4 h-4 mr-2" />
                              Generate AI Summary
                            </Button>
                          )}
                          <Button
                            onClick={() => handleViewDocument(doc)}
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                          >
                            <Eye className="w-4 h-4 mr-2" />
                            View
                          </Button>
                          <Button
                            onClick={() => handleDelete(doc.id)}
                            variant="outline"
                            className="text-red-600 hover:bg-red-50 border-red-300"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <Shield className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                <p className="text-white text-lg">No documents in secure vault yet</p>
                <p className="text-gray-400 mt-2">Upload your first document above to get started</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Security Features */}
        <Card className="soro-card border-4 border-green-500">
          <CardHeader className="bg-green-900 bg-opacity-50">
            <CardTitle className="flex items-center gap-2" style={{color: 'rgb(212, 175, 55)'}}>
              <Shield className="w-6 h-6" />
              Your Security Guarantees
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3 p-4 bg-white rounded-lg">
                <Lock className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-gray-900">Encrypted Storage</h4>
                  <p className="text-sm text-gray-700">All files encrypted at rest in private vault</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 bg-white rounded-lg">
                <Unlock className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-gray-900">Temporary Access</h4>
                  <p className="text-sm text-gray-700">View links expire in 5 minutes automatically</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 bg-white rounded-lg">
                <FileText className="w-6 h-6 text-purple-600 flex-shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-gray-900">Access Audit Trail</h4>
                  <p className="text-sm text-gray-700">Every access logged with timestamp and user</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 bg-white rounded-lg">
                <Brain className="w-6 h-6 text-pink-600 flex-shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-gray-900">AI Document Analysis</h4>
                  <p className="text-sm text-gray-700">Smart summaries and key point extraction</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
