import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  AlertCircle,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Filter,
  ArrowUpDown,
  Calendar,
  Activity,
  ThumbsUp,
  ThumbsDown
} from 'lucide-react';
import { format } from 'date-fns';
import MobileSelect from '@/components/ui/MobileSelect';

export default function FallHistory() {
  const [fallEvents, setFallEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('timestamp');
  const [sortOrder, setSortOrder] = useState('desc');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [note, setNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    loadFallEvents();
  }, []);

  useEffect(() => {
    applyFiltersAndSort();
  }, [fallEvents, sortBy, sortOrder, filterStatus]);

  const loadFallEvents = async () => {
    setLoading(true);
    try {
      // Query FactoryJob for FALL_EVENT types
      const events = await base44.entities.FactoryJob.filter({
        job_type: 'FALL_EVENT'
      });

      setFallEvents(events);
    } catch (error) {
      console.error('Error loading fall events:', error);
    }
    setLoading(false);
  };

  const applyFiltersAndSort = () => {
    let filtered = [...fallEvents];

    // Apply status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(e => {
        const decision = e.context?.decision;
        return decision === filterStatus;
      });
    }

    // Sort
    filtered.sort((a, b) => {
      let aVal, bVal;

      switch (sortBy) {
        case 'timestamp':
          aVal = new Date(a.created_date);
          bVal = new Date(b.created_date);
          break;
        case 'confidence':
          aVal = a.context?.confidence || 0;
          bVal = b.context?.confidence || 0;
          break;
        case 'status':
          aVal = a.overall_status || '';
          bVal = b.overall_status || '';
          break;
        default:
          aVal = a.created_date;
          bVal = b.created_date;
      }

      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

    setFilteredEvents(filtered);
  };

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handleMarkFalsePositive = async (eventId) => {
    try {
      const event = fallEvents.find(e => e.id === eventId);
      if (!event) return;

      // Update degradation reasons to include false_positive
      const updatedReasons = [
        ...(event.degradation_reasons || []),
        'false_positive'
      ];

      await base44.entities.FactoryJob.update(eventId, {
        degradation_reasons: updatedReasons,
        overall_status: 'DEGRADED'
      });

      // Log the update
      await base44.entities.FactoryJobAuditLog.create({
        job_id: eventId,
        action_type: 'STATUS_CHANGED',
        previous_status: event.overall_status,
        new_status: 'DEGRADED',
        recorded_at: new Date().toISOString(),
        source: 'user_action',
        actor: 'User',
        details: 'Marked as false positive',
        reason: 'User confirmed this was not a real fall'
      });

      alert('✅ Marked as false positive');
      loadFallEvents();
    } catch (error) {
      alert('❌ Failed to update: ' + error.message);
    }
  };

  const handleConfirmRealFall = async (eventId) => {
    try {
      await base44.entities.FactoryJob.update(eventId, {
        overall_status: 'COMPLETED'
      });

      await base44.entities.FactoryJobAuditLog.create({
        job_id: eventId,
        action_type: 'STATUS_CHANGED',
        recorded_at: new Date().toISOString(),
        source: 'user_action',
        actor: 'User',
        details: 'Confirmed as real fall'
      });

      alert('✅ Confirmed as real fall');
      loadFallEvents();
    } catch (error) {
      alert('❌ Failed to update: ' + error.message);
    }
  };

  const handleAddNote = async () => {
    if (!note.trim() || !selectedEvent) return;

    setSavingNote(true);
    try {
      // Add note to context
      const updatedContext = {
        ...(selectedEvent.context || {}),
        user_notes: [
          ...(selectedEvent.context?.user_notes || []),
          {
            note: note.trim(),
            added_at: new Date().toISOString(),
            added_by: 'User'
          }
        ]
      };

      await base44.entities.FactoryJob.update(selectedEvent.id, {
        context: updatedContext
      });

      alert('✅ Note added');
      setNote('');
      setSelectedEvent(null);
      loadFallEvents();
    } catch (error) {
      alert('❌ Failed to add note: ' + error.message);
    }
    setSavingNote(false);
  };

  const getDecisionBadge = (decision) => {
    switch (decision) {
      case 'SOS':
        return (
          <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
            <AlertCircle className="w-3 h-3 mr-1" />
            SOS
          </Badge>
        );
      case 'CHECK':
        return (
          <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
            <AlertCircle className="w-3 h-3 mr-1" />
            CHECK
          </Badge>
        );
      case 'OK':
        return (
          <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            OK
          </Badge>
        );
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'COMPLETED':
        return <Badge className="bg-green-500/20 text-green-400">Resolved</Badge>;
      case 'DEGRADED':
        return <Badge className="bg-yellow-500/20 text-yellow-400">False Positive</Badge>;
      case 'FAILED':
        return <Badge className="bg-red-500/20 text-red-400">Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const stats = {
    total: fallEvents.length,
    sos: fallEvents.filter(e => e.context?.decision === 'SOS').length,
    check: fallEvents.filter(e => e.context?.decision === 'CHECK').length,
    falsePositives: fallEvents.filter(e => 
      e.degradation_reasons?.includes('false_positive')
    ).length
  };

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 soro-gold-text">Fall Detection History</h1>
          <p className="text-gray-400">Review and annotate past fall events</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="soro-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Total Events</p>
                  <p className="text-2xl font-bold">{stats.total}</p>
                </div>
                <Activity className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="soro-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Emergency (SOS)</p>
                  <p className="text-2xl font-bold">{stats.sos}</p>
                </div>
                <AlertCircle className="w-8 h-8 text-red-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="soro-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Check Alerts</p>
                  <p className="text-2xl font-bold">{stats.check}</p>
                </div>
                <AlertCircle className="w-8 h-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="soro-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">False Positives</p>
                  <p className="text-2xl font-bold">{stats.falsePositives}</p>
                </div>
                <XCircle className="w-8 h-8 text-gray-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Sort */}
        <Card className="soro-card mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Filters & Sort</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <MobileSelect
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  options={[
                    { value: 'all', label: 'All Events' },
                    { value: 'SOS', label: 'SOS Only' },
                    { value: 'CHECK', label: 'CHECK Only' },
                    { value: 'OK', label: 'OK Only' }
                  ]}
                />
              </div>

              <div className="flex items-center gap-2">
                <ArrowUpDown className="w-4 h-4 text-gray-400" />
                <MobileSelect
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  options={[
                    { value: 'timestamp', label: 'Sort by Time' },
                    { value: 'confidence', label: 'Sort by Confidence' },
                    { value: 'status', label: 'Sort by Status' }
                  ]}
                />
                <Button
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  variant="outline"
                  size="sm"
                  className="soro-btn"
                >
                  {sortOrder === 'asc' ? '↑' : '↓'}
                </Button>
              </div>

              <div className="ml-auto">
                <p className="text-sm text-gray-400">
                  Showing {filteredEvents.length} of {fallEvents.length} events
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Events List */}
        {filteredEvents.length === 0 ? (
          <Alert>
            <AlertCircle className="w-4 h-4" />
            <AlertDescription>No fall events found matching your filters.</AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-4">
            {filteredEvents.map(event => (
              <Card key={event.id} className="soro-card">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span className="text-sm">
                          {format(new Date(event.created_date), 'PPpp')}
                        </span>
                        {getDecisionBadge(event.context?.decision)}
                        {getStatusBadge(event.overall_status)}
                      </div>
                      <CardTitle className="text-sm text-gray-400">
                        Job ID: {event.job_id}
                      </CardTitle>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-gray-400 mb-1">Confidence</p>
                      <p className="text-lg font-bold">
                        {((event.context?.confidence || 0) * 100).toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400 mb-1">Watch Impact</p>
                      <p className="text-lg">
                        {event.context?.watch_impact ? '✓ Yes' : '✗ No'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-400 mb-1">Ring Impact</p>
                      <p className="text-lg">
                        {event.context?.ring_impact ? '✓ Yes' : '✗ No'}
                      </p>
                    </div>
                  </div>

                  {/* User Notes */}
                  {event.context?.user_notes && event.context.user_notes.length > 0 && (
                    <div className="mb-4 p-3 border border-blue-500/30 rounded-lg bg-blue-500/5">
                      <p className="text-sm font-semibold mb-2 flex items-center gap-2">
                        <MessageSquare className="w-4 h-4" />
                        Notes
                      </p>
                      {event.context.user_notes.map((n, idx) => (
                        <div key={idx} className="text-sm text-gray-300 mb-1">
                          <span className="text-gray-500">
                            {format(new Date(n.added_at), 'MMM d, HH:mm')}:
                          </span>{' '}
                          {n.note}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2">
                    {!event.degradation_reasons?.includes('false_positive') && (
                      <Button
                        onClick={() => handleMarkFalsePositive(event.id)}
                        variant="outline"
                        size="sm"
                        className="soro-btn"
                      >
                        <ThumbsDown className="w-4 h-4 mr-2" />
                        Mark False Positive
                      </Button>
                    )}
                    {event.overall_status !== 'COMPLETED' && (
                      <Button
                        onClick={() => handleConfirmRealFall(event.id)}
                        variant="outline"
                        size="sm"
                        className="soro-btn"
                      >
                        <ThumbsUp className="w-4 h-4 mr-2" />
                        Confirm Real Fall
                      </Button>
                    )}
                    <Button
                      onClick={() => setSelectedEvent(event)}
                      variant="outline"
                      size="sm"
                      className="soro-btn"
                    >
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Add Note
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Add Note Modal */}
        {selectedEvent && (
          <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
            <Card className="soro-card max-w-lg w-full">
              <CardHeader>
                <CardTitle>Add Note to Event</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add your observations or comments about this event..."
                  rows={4}
                />
                <div className="flex gap-2">
                  <Button
                    onClick={handleAddNote}
                    disabled={savingNote || !note.trim()}
                    className="flex-1 soro-btn-blue"
                  >
                    {savingNote ? 'Saving...' : 'Save Note'}
                  </Button>
                  <Button
                    onClick={() => {
                      setSelectedEvent(null);
                      setNote('');
                    }}
                    variant="outline"
                    className="soro-btn"
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}