import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Users, ChevronDown, User, Baby, Heart } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function ProfileSwitcher({ currentMemberId, onMemberChange }) {
  const [familyMembers, setFamilyMembers] = useState([]);
  const [currentMember, setCurrentMember] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadFamilyMembers();
  }, []);

  useEffect(() => {
    if (currentMemberId && familyMembers.length > 0) {
      const member = familyMembers.find(m => m.id === currentMemberId);
      setCurrentMember(member);
    }
  }, [currentMemberId, familyMembers]);

  const loadFamilyMembers = async () => {
    try {
      const members = await base44.entities.FamilyMember.filter({ is_active: true }, 'emergency_contact_priority');
      setFamilyMembers(members);
      
      // If no member is selected, select the primary or first member
      if (!currentMemberId && members.length > 0) {
        const primary = members.find(m => m.is_primary) || members[0];
        setCurrentMember(primary);
        onMemberChange(primary.id);
      }
    } catch (error) {
      console.error("Error loading family members:", error);
    }
    setIsLoading(false);
  };

  const handleMemberSelect = (memberId) => {
    const member = familyMembers.find(m => m.id === memberId);
    setCurrentMember(member);
    onMemberChange(memberId);
  };

  const getAgeDisplay = (member) => {
    if (!member.date_of_birth) return '';
    const age = member.age || calculateAge(member.date_of_birth);
    return ` (${age})`;
  };

  const calculateAge = (dob) => {
    const today = new Date();
    const birthDate = new Date(dob);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const getMemberIcon = (member) => {
    if (!member.date_of_birth) return User;
    const age = member.age || calculateAge(member.date_of_birth);
    if (age < 13) return Baby;
    if (age > 60) return Heart;
    return User;
  };

  const getRelationshipColor = (relationship) => {
    const colors = {
      self: 'bg-blue-100 text-blue-800',
      spouse: 'bg-purple-100 text-purple-800',
      child: 'bg-green-100 text-green-800',
      parent: 'bg-orange-100 text-orange-800',
      grandparent: 'bg-pink-100 text-pink-800',
      other: 'bg-gray-100 text-gray-800'
    };
    return colors[relationship] || colors.other;
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg border animate-pulse">
        <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
        <div className="w-32 h-4 bg-gray-200 rounded"></div>
      </div>
    );
  }

  if (familyMembers.length === 0) {
    return (
      <div className="text-sm text-gray-500 px-4 py-2">
        No family members yet
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          className="flex items-center gap-3 px-4 py-6 h-auto bg-white hover:bg-gray-50 border-2 border-gray-200 hover:border-blue-300 transition-all"
        >
          <Avatar className="h-10 w-10 border-2 border-blue-200">
            {currentMember?.profile_photo_url ? (
              <AvatarImage src={currentMember.profile_photo_url} alt={currentMember.member_name} />
            ) : (
              <AvatarFallback className="bg-blue-100 text-blue-600">
                {currentMember?.member_name?.charAt(0)?.toUpperCase() || 'F'}
              </AvatarFallback>
            )}
          </Avatar>
          <div className="flex flex-col items-start">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-900">
                {currentMember?.member_name || 'Family'}
              </span>
              {currentMember?.is_primary && (
                <Badge className="bg-blue-100 text-blue-800 text-xs">Primary</Badge>
              )}
            </div>
            {currentMember && (
              <span className="text-xs text-gray-600 capitalize">
                {currentMember.relationship}{getAgeDisplay(currentMember)}
              </span>
            )}
          </div>
          <ChevronDown className="w-4 h-4 text-gray-500 ml-auto" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-80">
        <DropdownMenuLabel className="flex items-center gap-2 text-base">
          <Users className="w-4 h-4" />
          Switch Family Member
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        {familyMembers.map((member) => {
          const Icon = getMemberIcon(member);
          return (
            <DropdownMenuItem
              key={member.id}
              onClick={() => handleMemberSelect(member.id)}
              className={`flex items-center gap-3 p-3 cursor-pointer ${
                currentMember?.id === member.id ? 'bg-blue-50' : ''
              }`}
            >
              <Avatar className="h-8 w-8">
                {member.profile_photo_url ? (
                  <AvatarImage src={member.profile_photo_url} alt={member.member_name} />
                ) : (
                  <AvatarFallback className="bg-gray-100 text-gray-600">
                    {member.member_name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                )}
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Icon className="w-3 h-3 text-gray-500" />
                  <span className="font-medium text-gray-900">
                    {member.member_name}
                  </span>
                  {member.is_primary && (
                    <Badge className="bg-blue-100 text-blue-800 text-xs">Primary</Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <Badge variant="outline" className={`text-xs ${getRelationshipColor(member.relationship)}`}>
                    {member.relationship}
                  </Badge>
                  {member.date_of_birth && (
                    <span className="text-xs text-gray-500">
                      Age {member.age || calculateAge(member.date_of_birth)}
                    </span>
                  )}
                </div>
              </div>
              {currentMember?.id === member.id && (
                <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
              )}
            </DropdownMenuItem>
          );
        })}
        
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => window.location.href = '/FamilyManagement'}
          className="text-blue-600 font-medium p-3 cursor-pointer"
        >
          <Users className="w-4 h-4 mr-2" />
          Manage Family Members
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}