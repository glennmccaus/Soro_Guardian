import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  CreditCard,
  Plus,
  Calendar,
  AlertTriangle,
  ExternalLink,
  Edit,
  Trash2,
  Camera,
  CheckCircle
} from "lucide-react";
import { format, isAfter, addMonths, parseISO } from 'date-fns';

export default function CardWallet() {
  const [cards, setCards] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expiringCards, setExpiringCards] = useState([]);

  useEffect(() => {
    loadCards();
  }, []);

  const loadCards = async () => {
    setIsLoading(true);
    try {
      const allCards = await base44.entities.ImportantCard.list('-created_date');
      setCards(allCards);

      // Find cards expiring in next 3 months
      const threeMonthsFromNow = addMonths(new Date(), 3);
      const expiring = allCards.filter(card => 
        card.expiry_date && 
        isAfter(threeMonthsFromNow, parseISO(card.expiry_date)) &&
        isAfter(parseISO(card.expiry_date), new Date())
      );
      setExpiringCards(expiring);
    } catch (error) {
      console.error("Error loading cards:", error);
    }
    setIsLoading(false);
  };

  const handleDelete = async (cardId) => {
    if (confirm("Delete this card? This cannot be undone.")) {
      try {
        await base44.entities.ImportantCard.delete(cardId);
        loadCards();
      } catch (error) {
        console.error("Error deleting card:", error);
      }
    }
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

  const getCardColor = (cardType) => {
    const colors = {
      medicare: 'bg-green-50 border-green-300',
      pension_card: 'bg-blue-50 border-blue-300',
      drivers_license: 'bg-gray-50 border-gray-300',
      private_health_insurance: 'bg-purple-50 border-purple-300',
      healthcare_card: 'bg-teal-50 border-teal-300',
      seniors_card: 'bg-orange-50 border-orange-300',
      concession_card: 'bg-pink-50 border-pink-300',
      other: 'bg-gray-50 border-gray-300'
    };
    return colors[cardType] || 'bg-gray-50 border-gray-300';
  };

  const isExpiringSoon = (expiryDate) => {
    if (!expiryDate) return false;
    const threeMonthsFromNow = addMonths(new Date(), 3);
    return isAfter(threeMonthsFromNow, parseISO(expiryDate)) && 
           isAfter(parseISO(expiryDate), new Date());
  };

  const isExpired = (expiryDate) => {
    if (!expiryDate) return false;
    return isAfter(new Date(), parseISO(expiryDate));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-center">
          <CreditCard className="w-12 h-12 mx-auto mb-4 text-blue-600 animate-pulse" />
          <p className="text-gray-600">Loading your cards...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8" style={{backgroundColor: 'rgb(var(--soro-bg))'}}>
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold soro-gold-text mb-2">
            💳 My Card Wallet
          </h1>
          <p className="text-base md:text-lg text-gray-400">
            All your important cards in one place - always with you
          </p>
        </div>

        {/* Expiry Alerts */}
        {expiringCards.length > 0 && (
          <Alert className="border-orange-500 bg-orange-50">
            <AlertTriangle className="w-5 h-5 text-orange-600" />
            <AlertDescription className="text-orange-900">
              <strong>⏰ {expiringCards.length} card{expiringCards.length > 1 ? 's' : ''} expiring soon!</strong>
              <div className="mt-2 space-y-1">
                {expiringCards.map(card => (
                  <p key={card.id} className="text-sm">
                    • {card.card_name} expires {format(parseISO(card.expiry_date), 'MMM d, yyyy')}
                  </p>
                ))}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Add Card Button */}
        <div className="flex justify-center">
          <Button
            onClick={() => window.location.href = '/ImportWizard'}
            className="h-16 text-xl bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
          >
            <Camera className="w-6 h-6 mr-3" />
            Scan New Card
          </Button>
        </div>

        {/* Cards Grid */}
        {cards.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cards.map(card => (
              <Card 
                key={card.id} 
                className={`soro-card shadow-lg border-2 ${getCardColor(card.card_type)} ${
                  isExpired(card.expiry_date) ? 'opacity-60' : ''
                }`}
              >
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-3xl">{getCardIcon(card.card_type)}</span>
                      <span className="text-lg text-gray-900">{card.card_name}</span>
                    </div>
                    {card.is_primary && (
                      <Badge className="bg-blue-600 text-white text-xs">Primary</Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Card Image */}
                  {card.front_image_url && (
                    <div className="relative group">
                      <img
                        src={card.front_image_url}
                        alt={card.card_name}
                        className="w-full h-48 object-cover rounded-lg border-2 border-gray-300 cursor-pointer"
                        onClick={() => window.open(card.front_image_url, '_blank')}
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all rounded-lg flex items-center justify-center">
                        <ExternalLink className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                  )}

                  {/* Card Details */}
                  <div className="space-y-2">
                    {card.holder_name && (
                      <div>
                        <p className="text-xs text-gray-600">Name on Card</p>
                        <p className="font-semibold text-gray-900">{card.holder_name}</p>
                      </div>
                    )}

                    {card.card_number && (
                      <div>
                        <p className="text-xs text-gray-600">Card Number</p>
                        <p className="font-mono font-semibold text-gray-900">{card.card_number}</p>
                      </div>
                    )}

                    {card.provider && (
                      <div>
                        <p className="text-xs text-gray-600">Provider</p>
                        <p className="font-semibold text-gray-900">{card.provider}</p>
                      </div>
                    )}

                    {card.contact_phone && (
                      <div>
                        <p className="text-xs text-gray-600">Contact</p>
                        <a href={`tel:${card.contact_phone}`} className="text-blue-600 hover:underline">
                          {card.contact_phone}
                        </a>
                      </div>
                    )}

                    {/* Expiry Status */}
                    {card.expiry_date && (
                      <div className="pt-3 border-t">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs text-gray-600">Expires</p>
                            <p className="font-semibold text-gray-900">
                              {format(parseISO(card.expiry_date), 'MMM d, yyyy')}
                            </p>
                          </div>
                          {isExpired(card.expiry_date) ? (
                            <Badge variant="destructive">Expired</Badge>
                          ) : isExpiringSoon(card.expiry_date) ? (
                            <Badge className="bg-orange-500 text-white">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              Expiring Soon
                            </Badge>
                          ) : (
                            <Badge className="bg-green-500 text-white">
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Valid
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(card.id)}
                      className="flex-1 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="soro-card shadow-lg">
            <CardContent className="text-center py-12">
              <CreditCard className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-xl font-semibold text-white mb-2">No Cards Yet</h3>
              <p className="text-gray-400 mb-6">
                Scan your Medicare, pension, and other important cards
              </p>
              <Button
                onClick={() => window.location.href = '/ImportWizard'}
                className="h-16 text-xl bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Camera className="w-6 h-6 mr-3" />
                Scan Your First Card
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Help Section */}
        <Card className="soro-card shadow-lg bg-blue-50 border-2 border-blue-300">
          <CardContent className="p-6">
            <h3 className="font-bold text-blue-900 text-lg mb-3">💡 Why Keep Cards Here?</h3>
            <ul className="space-y-2 text-blue-800">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <span>Always have your cards with you - even if you forget your wallet</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <span>Get reminders before cards expire</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <span>Easy to show at doctor's office or pharmacy</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <span>Emergency responders can see your Medicare details</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}