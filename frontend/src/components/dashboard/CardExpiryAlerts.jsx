import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CreditCard, AlertTriangle, Calendar, ExternalLink, Camera } from "lucide-react";
import { format, isAfter, addMonths, parseISO, differenceInDays, isValid } from 'date-fns';
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function CardExpiryAlerts() {
  const [cards, setCards] = useState([]);
  const [expiringCards, setExpiringCards] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const formatSafeDate = (dateValue, formatString) => {
    if (!dateValue) return 'No date';
    try {
      const date = typeof dateValue === 'string' ? parseISO(dateValue) : new Date(dateValue);
      if (isValid(date)) {
        return format(date, formatString);
      }
      return 'Invalid date';
    } catch (e) {
      return 'Invalid date';
    }
  };

  const isValidDate = (dateValue) => {
    if (!dateValue) return false;
    try {
      const date = typeof dateValue === 'string' ? parseISO(dateValue) : new Date(dateValue);
      return isValid(date);
    } catch (e) {
      return false;
    }
  };

  useEffect(() => {
    loadCards();
  }, []);

  const loadCards = async () => {
    try {
      const allCards = await base44.entities.ImportantCard.list('-expiry_date');
      setCards(allCards);

      // Find cards expiring in next 3 months
      const threeMonthsFromNow = addMonths(new Date(), 3);
      const now = new Date();
      
      const expiring = allCards.filter(card => {
        if (!card.expiry_date || !isValidDate(card.expiry_date)) return false;
        
        try {
          const expiryDate = parseISO(card.expiry_date);
          return isAfter(threeMonthsFromNow, expiryDate) && isAfter(expiryDate, now);
        } catch (e) {
          return false;
        }
      });
      
      // Sort by urgency (closest to expiry first)
      expiring.sort((a, b) => {
        try {
          const daysA = differenceInDays(parseISO(a.expiry_date), now);
          const daysB = differenceInDays(parseISO(b.expiry_date), now);
          return daysA - daysB;
        } catch (e) {
          return 0;
        }
      });

      setExpiringCards(expiring);
    } catch (error) {
      console.error("Error loading cards:", error);
    }
    setIsLoading(false);
  };

  const getCardIcon = (cardType) => {
    const icons = {
      medicare: '🏥',
      pension_card: '💳',
      drivers_license: '🪪',
      private_health_insurance: '🏥',
      healthcare_card: '💚',
      seniors_card: '👴',
      concession_card: '🎫',
      other: '💳'
    };
    return icons[cardType] || '💳';
  };

  const getDaysUntilExpiry = (expiryDate) => {
    if (!isValidDate(expiryDate)) return 0;
    try {
      return differenceInDays(parseISO(expiryDate), new Date());
    } catch (e) {
      return 0;
    }
  };

  const getUrgencyColor = (days) => {
    if (days <= 30) return 'bg-red-500';
    if (days <= 60) return 'bg-orange-500';
    return 'bg-yellow-500';
  };

  const getUrgencyText = (days) => {
    if (days <= 7) return 'Expires this week!';
    if (days <= 30) return 'Expires this month';
    if (days <= 60) return 'Expires in 2 months';
    return 'Expires in 3 months';
  };

  if (isLoading) {
    return null;
  }

  if (expiringCards.length === 0 && cards.length === 0) {
    return (
      <Card className="soro-card shadow-lg border-blue-200">
        <CardContent className="p-6">
          <div className="text-center">
            <CreditCard className="w-12 h-12 mx-auto mb-3 text-blue-400" />
            <h3 className="font-bold text-white mb-2">No Cards Stored Yet</h3>
            <p className="text-gray-400 mb-4">
              Scan your Medicare, pension, and driver's license so they're always with you
            </p>
            <Link to={createPageUrl("ImportWizard")}>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                <Camera className="w-4 h-4 mr-2" />
                Scan Your First Card
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (expiringCards.length === 0) {
    return (
      <Card className="soro-card shadow-lg border-green-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-green-500" />
            Important Cards
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-3 bg-white rounded-lg">
            <div>
              <p className="font-semibold text-gray-900">✓ All Cards Valid</p>
              <p className="text-sm text-gray-600">{cards.length} cards tracked - all good!</p>
            </div>
            <Link to={createPageUrl("CardWallet")}>
              <Button variant="outline" size="sm">
                View Cards
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="soro-card shadow-lg border-4 border-orange-500">
      <CardHeader className="bg-orange-50">
        <CardTitle className="flex items-center gap-2 text-orange-900">
          <AlertTriangle className="w-6 h-6 text-orange-600" />
          ⚠️ Cards Expiring Soon
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-4 space-y-3">
        <Alert className="border-orange-300 bg-orange-50">
          <AlertDescription className="text-orange-900 font-semibold">
            {expiringCards.length} card{expiringCards.length > 1 ? 's' : ''} need{expiringCards.length === 1 ? 's' : ''} renewal soon!
          </AlertDescription>
        </Alert>

        <div className="space-y-3">
          {expiringCards.slice(0, 3).map(card => {
            const days = getDaysUntilExpiry(card.expiry_date);
            return (
              <div key={card.id} className="p-4 bg-white rounded-lg border-2 border-orange-200">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{getCardIcon(card.card_type)}</span>
                    <div>
                      <p className="font-bold text-gray-900">{card.card_name}</p>
                      {card.card_number && (
                        <p className="text-xs text-gray-600 font-mono">{card.card_number}</p>
                      )}
                    </div>
                  </div>
                  <Badge className={`${getUrgencyColor(days)} text-white text-xs`}>
                    {days} days
                  </Badge>
                </div>
                
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <Calendar className="w-4 h-4" />
                  <span>Expires: {formatSafeDate(card.expiry_date, 'MMM d, yyyy')}</span>
                  <span className="text-orange-600 font-medium">• {getUrgencyText(days)}</span>
                </div>

                {card.front_image_url && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-3"
                    onClick={() => window.open(card.front_image_url, '_blank')}
                  >
                    <ExternalLink className="w-3 h-3 mr-2" />
                    View Card
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t flex gap-2">
          <Link to={createPageUrl("CardWallet")} className="flex-1">
            <Button variant="outline" className="w-full">
              View All Cards
            </Button>
          </Link>
          <Link to={createPageUrl("ImportWizard")} className="flex-1">
            <Button className="w-full bg-orange-600 hover:bg-orange-700 text-white">
              <Camera className="w-4 h-4 mr-2" />
              Scan Renewed Card
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}