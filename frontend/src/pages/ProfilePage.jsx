import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import ProfileCard from '../components/ProfileCard';
import LoadingSpinner from '../components/LoadingSpinner';

const ProfilePage = () => {
  const { user, loading } = useAuth();
  const [profileData, setProfileData] = useState(null);

  useEffect(() => {
    if (user) {
      setProfileData(user);
    }
  }, [user]);

  if (loading || !profileData) return <LoadingSpinner fullScreen />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Your Profile</h1>
        <p className="mt-2 text-slate-400">Manage your account details and preferences.</p>
      </div>
      
      <div className="max-w-3xl">
        <ProfileCard user={profileData} />
      </div>
    </div>
  );
};

export default ProfilePage;
