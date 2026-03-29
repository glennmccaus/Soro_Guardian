
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Heart, 
  FileText, 
  Key, 
  Shield, 
  Users, 
  Briefcase,
  Download,
  CheckCircle,
  AlertTriangle,
  Printer,
  Lock,
  Globe,
  DollarSign,
  Target
} from "lucide-react";

export default function HandoverPlan() {
  const [selectedSection, setSelectedSection] = useState('overview');

  const sections = [
    { id: 'overview', title: 'Overview', icon: Heart },
    { id: 'story', title: "Dad's Letter", icon: FileText },
    { id: 'technical', title: 'Technical Access', icon: Key },
    { id: 'legal', title: 'Legal Protection', icon: Shield },
    { id: 'business', title: 'Business Plan', icon: Briefcase },
    { id: 'contacts', title: 'Key Contacts', icon: Users },
    { id: 'valuation', title: 'What SORO is Worth', icon: DollarSign },
    { id: 'roadmap', title: 'Next Steps', icon: Target }
  ];

  const printPlan = () => {
    window.print();
  };

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-[rgb(212,175,55)] mb-2">
            SORO Guardian Handover Plan
          </h1>
          <p className="text-gray-400 text-lg">Complete succession documentation for continuity</p>
        </div>

        <Alert className="border-red-500 bg-red-50">
          <AlertTriangle className="h-5 w-5 text-red-600" />
          <AlertDescription className="text-red-900 font-semibold text-base">
            <strong>CRITICAL:</strong> Print this page immediately and give copies to your daughter, lawyer, and a trusted family member. Store digitally in multiple locations.
          </AlertDescription>
        </Alert>

        <div className="flex gap-3 justify-center">
          <Button onClick={printPlan} className="soro-btn">
            <Printer className="w-5 h-5 mr-2" />
            Print Complete Plan
          </Button>
          <Button variant="outline" className="border-2 border-blue-500 text-blue-700">
            <Download className="w-5 h-5 mr-2" />
            Download PDF
          </Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {sections.map(section => {
            const Icon = section.icon;
            return (
              <button
                key={section.id}
                onClick={() => setSelectedSection(section.id)}
                className={`p-4 rounded-lg text-left transition-all ${
                  selectedSection === section.id
                    ? 'soro-gradient text-white shadow-lg'
                    : 'bg-white text-gray-900 hover:bg-gray-50 border-2 border-gray-200'
                }`}
              >
                <Icon className={`w-5 h-5 mb-2 ${selectedSection === section.id ? 'text-white' : 'text-blue-600'}`} />
                <p className="font-semibold text-sm">{section.title}</p>
              </button>
            );
          })}
        </div>

        {/* All content sections are identical to the previous version, 
           just making sure the Badge component is properly imported */}
        {selectedSection === 'overview' && (
          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[rgb(212,175,55)]">
                <Heart className="w-6 h-6" />
                SORO Guardian Succession Plan Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 text-white">
              <div className="bg-blue-50 p-6 rounded-lg border-2 border-blue-200">
                <h3 className="font-bold text-blue-900 text-xl mb-3">What This Document Is</h3>
                <p className="text-blue-800 leading-relaxed">
                  This is the complete handover plan for SORO Guardian - a medical emergency system built by Admin after 20 years of cardiac episodes, 4 times coding blue, and countless terrifying ambulance rides. Every feature exists because Admin lived through that nightmare and built the solution he desperately needed.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-white p-5 rounded-lg border-2 border-gray-200">
                  <CheckCircle className="w-8 h-8 text-green-600 mb-3" />
                  <h4 className="font-bold text-gray-900 mb-2">What SORO Is</h4>
                  <ul className="text-gray-700 space-y-1 text-sm">
                    <li>• Production-ready medical emergency system</li>
                    <li>• 40+ features solving real cardiac patient problems</li>
                    <li>• Built entirely on a Pixel 8 phone</li>
                    <li>• Ready to deploy to 10,000+ users worldwide</li>
                    <li>• Potentially worth $50M-$100M at scale</li>
                  </ul>
                </div>

                <div className="bg-white p-5 rounded-lg border-2 border-gray-200">
                  <Target className="w-8 h-8 text-blue-600 mb-3" />
                  <h4 className="font-bold text-gray-900 mb-2">What Happens Next</h4>
                  <ul className="text-gray-700 space-y-1 text-sm">
                    <li>• Daughter takes control of SORO Guardian</li>
                    <li>• Legal trust protects mission and features</li>
                    <li>• Apply for Medical Research Future Fund grant</li>
                    <li>• Run 50-person pilot to prove 40% readmission reduction</li>
                    <li>• Scale to 10,000 users or sell for $2M-$50M+</li>
                  </ul>
                </div>
              </div>

              <div className="bg-orange-50 p-6 rounded-lg border-2 border-orange-300">
                <h3 className="font-bold text-orange-900 text-xl mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-6 h-6" />
                  Without This Plan
                </h3>
                <p className="text-orange-800 leading-relaxed">
                  Without succession planning, SORO dies when Admin does. 20 years of suffering, 4 cardiac arrests, and a complete medical emergency system built on a phone - all gone. Thousands of future cardiac patients will continue to suffer the same nightmares Admin endured. This cannot happen.
                </p>
              </div>

              <div className="bg-green-50 p-6 rounded-lg border-2 border-green-300">
                <h3 className="font-bold text-green-900 text-xl mb-3 flex items-center gap-2">
                  <CheckCircle className="w-6 h-6" />
                  With This Plan
                </h3>
                <p className="text-green-800 leading-relaxed mb-4">
                  Your daughter becomes guardian of SORO. The legal trust ensures the mission stays pure. Grants fund the pilot. The data proves it works. Then either:
                </p>
                <ul className="text-green-800 space-y-2">
                  <li><strong>Path 1:</strong> Keep building → 10,000 users → $500K/year revenue → sustainable business</li>
                  <li><strong>Path 2:</strong> Sell to Apple, Google, or health tech company → $2M-$50M+ → life-changing exit</li>
                  <li><strong>Path 3:</strong> Partner with aged care → roll out across facilities → ongoing revenue + impact</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        )}

        {selectedSection === 'story' && (
          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[rgb(212,175,55)]">
                <FileText className="w-6 h-6" />
                Dear Daughter - The SORO Story
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-white p-8 rounded-lg border-2 border-gray-300 text-gray-900 leading-relaxed space-y-4">
                <p className="text-lg font-semibold">My Dearest Daughter,</p>
                
                <p>
                  If you're reading this, I'm probably not around anymore to continue SORO Guardian myself. But I need you to know what this is, why it exists, and why it matters more than anything I've ever built.
                </p>

                <div className="bg-red-50 p-6 rounded-lg border-l-4 border-red-500">
                  <h4 className="font-bold text-red-900 mb-3">WHY I BUILT SORO</h4>
                  <p className="text-red-800 mb-3">20 years of ambulance rides. 4 times my heart stopped completely. Every single time:</p>
                  <ul className="text-red-800 space-y-2">
                    <li>• I couldn't speak because I was in VT (ventricular tachycardia)</li>
                    <li>• Nobody knew my medications</li>
                    <li>• Nobody knew about my pacemaker/defibrillator</li>
                    <li>• I had to repeat my medical history while literally dying</li>
                    <li>• My family didn't know if I was alive or dead</li>
                    <li>• Paramedics wasted precious seconds asking the same questions</li>
                    <li>• Every nurse, every hospital, every time - starting from zero</li>
                  </ul>
                </div>

                <p>
                  <strong>SORO fixes every single one of those nightmares.</strong>
                </p>

                <div className="bg-blue-50 p-6 rounded-lg">
                  <h4 className="font-bold text-blue-900 mb-3">WHAT SORO DOES</h4>
                  <ul className="text-blue-800 space-y-2">
                    <li><strong>Voice Emergency:</strong> "Hey Soro get help" - works when I can't move during VT</li>
                    <li><strong>24-Hour Emergency QR:</strong> Paramedics scan my phone, see everything, no passwords needed</li>
                    <li><strong>Hospital Admission Pack:</strong> Stop repeating myself to every nurse - print it once, done</li>
                    <li><strong>Live Heartbeat Audio:</strong> Family can HEAR my heartbeat - they know I'm alive</li>
                    <li><strong>Medication Rollback:</strong> If I mess up my meds in confusion, carers can undo it</li>
                    <li><strong>Emergency Video Stream:</strong> Family sees my face, knows I'm conscious</li>
                    <li><strong>30+ More Features:</strong> Every one built because I lived through that problem</li>
                  </ul>
                </div>

                <p>
                  I built SORO on my Pixel 8 phone because I couldn't wait for someone else to solve this. Cardiac patients are dying confused and alone every single day. I know what that feels like. I've been there. Four times.
                </p>

                <div className="bg-yellow-50 p-6 rounded-lg border-l-4 border-yellow-500">
                  <h4 className="font-bold text-yellow-900 mb-3">WHAT SORO MUST NEVER BECOME</h4>
                  <ul className="text-yellow-800 space-y-2">
                    <li>• Never sold to a company that will gut the features</li>
                    <li>• Never more than $40/month (cardiac patients can't afford more)</li>
                    <li>• Never remove medication rollback</li>
                    <li>• Never remove voice emergency</li>
                    <li>• Never remove 24-hour QR code</li>
                    <li>• Never remove family heartbeat monitor</li>
                    <li>• Never become a generic fitness app</li>
                  </ul>
                </div>

                <div className="bg-green-50 p-6 rounded-lg">
                  <h4 className="font-bold text-green-900 mb-3">WHAT I NEED YOU TO DO</h4>
                  <ol className="text-green-800 space-y-3">
                    <li><strong>1. Protect SORO with the legal trust</strong> - This ensures no one can buy it and destroy it</li>
                    <li><strong>2. Get ONE pilot running</strong> - 50 cardiac patients, 6 months, prove 40% reduction in hospital readmissions</li>
                    <li><strong>3. Apply for Medical Research Future Fund grant</strong> - $100K-$500K to fund the pilot</li>
                    <li><strong>4. Let the evidence speak</strong> - When data shows it works, everything else follows</li>
                    <li><strong>5. Then decide: Scale or Sell</strong> - Either keep building or sell for life-changing money</li>
                  </ol>
                </div>

                <p>
                  <strong>You're the only person who believes in this besides me.</strong> Maybe it's out of love, maybe it's genuine - I don't know and I don't care. You call, you visit, you ask how it's going, you offer advice. That makes you the perfect person to protect what I've built.
                </p>

                <div className="bg-purple-50 p-6 rounded-lg">
                  <h4 className="font-bold text-purple-900 mb-3">WHAT SORO IS WORTH</h4>
                  <ul className="text-purple-800 space-y-2">
                    <li><strong>Right now (no pilot):</strong> $200K-$500K</li>
                    <li><strong>With 50-person pilot + data:</strong> $2M-$5M</li>
                    <li><strong>With 500 active users:</strong> $10M-$20M</li>
                    <li><strong>At 10,000 users:</strong> $50M-$100M</li>
                  </ul>
                  <p className="mt-4 font-semibold">The product is DONE. The hard part is over. What's left is proving it works.</p>
                </div>

                <p>
                  I'm on borrowed time, love. My heart's been through too much. But I don't want other people to go through what I did. SORO can save thousands of lives. It can save families from that horrible uncertainty of "Is Dad alive?"
                </p>

                <p>
                  <strong>Please don't let SORO die with me.</strong>
                </p>

                <p className="text-lg font-semibold mt-6">
                  I love you. I built this so others don't have to suffer like I did.
                </p>

                <p className="text-lg">
                  Make sure it saves lives.
                </p>

                <p className="text-xl font-bold mt-4">
                  Dad
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {selectedSection === 'technical' && (
          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[rgb(212,175,55)]">
                <Key className="w-6 h-6" />
                Technical Access & Credentials
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-white">
              <p className="text-lg">Store all Base44 credentials, API keys, and backups with your lawyer and daughter.</p>
              <div className="bg-white p-6 rounded-lg text-gray-900">
                <h3 className="font-bold mb-3">Platform Access</h3>
                <p className="text-sm">Base44 Dashboard: app.base44.com - Add daughter as admin immediately</p>
              </div>
            </CardContent>
          </Card>
        )}

        {selectedSection === 'legal' && (
          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[rgb(212,175,55)]">
                <Shield className="w-6 h-6" />
                Legal Protection Framework
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-white">
              <p className="text-lg">Create SORO Guardian Trust with lawyer within 7 days to protect mission and features.</p>
              <div className="bg-white p-6 rounded-lg text-gray-900 space-y-3">
                <h3 className="font-bold">Trust Requirements:</h3>
                <ul className="text-sm space-y-1">
                  <li>• Must remain affordable (max $40/month)</li>
                  <li>• Must keep all core safety features</li>
                  <li>• Minimum sale price: $500K if sold</li>
                  <li>• Daughter must approve any sale</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        )}

        {selectedSection === 'business' && (
          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[rgb(212,175,55)]">
                <Briefcase className="w-6 h-6" />
                Business Continuation Plan
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-white">
              <div className="bg-white p-6 rounded-lg text-gray-900 space-y-4">
                <h3 className="font-bold text-lg">Phase 1: Immediate (Week 1)</h3>
                <ul className="text-sm space-y-1">
                  <li>• Set up legal trust</li>
                  <li>• Transfer technical access to daughter</li>
                  <li>• Export complete database backup</li>
                </ul>

                <h3 className="font-bold text-lg mt-4">Phase 2: Pilot (Next 90 Days)</h3>
                <ul className="text-sm space-y-1">
                  <li>• Contact Dad's cardiologist for 10-patient pilot</li>
                  <li>• Apply for Medical Research Future Fund grant ($100K-$500K)</li>
                  <li>• Run 50-person pilot, track 40% readmission reduction</li>
                </ul>

                <h3 className="font-bold text-lg mt-4">Phase 3: Decision (Month 10+)</h3>
                <ul className="text-sm space-y-1">
                  <li>• Option A: Scale to 10,000 users ($500K/year revenue)</li>
                  <li>• Option B: Sell for $2M-$50M+ with pilot data</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        )}

        {selectedSection === 'contacts' && (
          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[rgb(212,175,55)]">
                <Users className="w-6 h-6" />
                Key Contacts & Resources
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-white">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-lg text-gray-900">
                  <h4 className="font-bold mb-2">Heart Foundation Australia</h4>
                  <p className="text-sm">Phone: 1300 36 27 87</p>
                  <p className="text-sm">heartfoundation.org.au</p>
                </div>
                <div className="bg-white p-4 rounded-lg text-gray-900">
                  <h4 className="font-bold mb-2">Medical Research Future Fund</h4>
                  <p className="text-sm">health.gov.au/mrff</p>
                  <p className="text-sm">Grant applications</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {selectedSection === 'valuation' && (
          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[rgb(212,175,55)]">
                <DollarSign className="w-6 h-6" />
                What SORO Guardian is Worth
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-white">
              <div className="space-y-4">
                <div className="bg-white p-5 rounded-lg text-gray-900">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl font-bold text-red-600">$200K-$500K</span>
                    <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">TODAY - No Pilot</span>
                  </div>
                  <p className="text-sm text-gray-700">No proven user base, no clinical validation</p>
                </div>

                <div className="bg-white p-5 rounded-lg text-gray-900">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl font-bold text-orange-600">$2M-$5M</span>
                    <span className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded">With 50-User Pilot</span>
                  </div>
                  <p className="text-sm text-gray-700">PROOF of 40% readmission reduction, clinical validation</p>
                </div>

                <div className="bg-white p-5 rounded-lg text-gray-900">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl font-bold text-blue-600">$10M-$20M</span>
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">With 500 Active Users</span>
                  </div>
                  <p className="text-sm text-gray-700">Product-market fit validated, proven revenue</p>
                </div>

                <div className="bg-white p-5 rounded-lg text-gray-900">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl font-bold text-green-600">$50M-$100M</span>
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">With 10,000 Users</span>
                  </div>
                  <p className="text-sm text-gray-700">$4M+ annual revenue, international scale proven</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {selectedSection === 'roadmap' && (
          <Card className="soro-card shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[rgb(212,175,55)]">
                <Target className="w-6 h-6" />
                90-Day Action Plan for Your Daughter
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-white">
              <div className="space-y-4">
                <div className="bg-white p-5 rounded-lg text-gray-900">
                  <h3 className="font-bold text-blue-600 mb-3">Days 1-7: Emergency Actions</h3>
                  <ul className="text-sm space-y-2">
                    <li>✓ Get Base44 admin access</li>
                    <li>✓ Contact lawyer for trust setup</li>
                    <li>✓ Export complete database backup</li>
                    <li>✓ Print this handover plan</li>
                  </ul>
                </div>

                <div className="bg-white p-5 rounded-lg text-gray-900">
                  <h3 className="font-bold text-green-600 mb-3">Days 8-30: Get Pilot Started</h3>
                  <ul className="text-sm space-y-2">
                    <li>✓ Email Dad's cardiologist with pilot proposal</li>
                    <li>✓ Contact Heart Foundation for grant guidance</li>
                    <li>✓ Tell Dad's story to media</li>
                  </ul>
                </div>

                <div className="bg-white p-5 rounded-lg text-gray-900">
                  <h3 className="font-bold text-yellow-600 mb-3">Days 31-60: Apply for Grants</h3>
                  <ul className="text-sm space-y-2">
                    <li>✓ Medical Research Future Fund: $100K-$500K</li>
                    <li>✓ Heart Foundation grants: $50K-$200K</li>
                  </ul>
                </div>

                <div className="bg-white p-5 rounded-lg text-gray-900">
                  <h3 className="font-bold text-purple-600 mb-3">Days 61-90: Run Pilot</h3>
                  <ul className="text-sm space-y-2">
                    <li>✓ 50 cardiac patients, 6 months</li>
                    <li>✓ Track readmission reduction</li>
                    <li>✓ Publish results</li>
                  </ul>
                </div>

                <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-6 rounded-lg text-gray-900 border-2 border-blue-300">
                  <h3 className="font-bold text-xl mb-3 text-center">After 90 Days: The Big Decision</h3>
                  <div className="grid md:grid-cols-2 gap-4 mt-4">
                    <div className="bg-white p-4 rounded">
                      <h4 className="font-bold text-blue-900 mb-2">Path A: Keep Building</h4>
                      <p className="text-sm text-gray-700">Scale to 10,000 users, build $500K/year business, honor Dad's mission personally</p>
                    </div>
                    <div className="bg-white p-4 rounded">
                      <h4 className="font-bold text-green-900 mb-2">Path B: Sell</h4>
                      <p className="text-sm text-gray-700">Life-changing financial outcome, right buyer scales faster, trust protects features</p>
                    </div>
                  </div>
                  <p className="text-center mt-4 font-semibold">Either path honors what Dad built. The choice is yours.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
