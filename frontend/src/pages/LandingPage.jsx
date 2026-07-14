import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, MapPin, Camera, BellRing, ArrowRight, CheckCircle2, AlertOctagon, User, BrainCircuit, Building, Mail, Info } from 'lucide-react';

const FeatureCard = ({ icon: Icon, title, description, delay }) => (
  <div className={`glass-card flex flex-col items-center p-8 text-center animate-fade-in`} style={{ animationDelay: delay }}>
    <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-500/10 text-primary-400 border border-primary-500/20 shadow-lg shadow-primary-500/10">
      <Icon className="h-8 w-8" />
    </div>
    <h3 className="mb-3 text-xl font-bold text-white">{title}</h3>
    <p className="text-slate-400 text-sm leading-relaxed">{description}</p>
  </div>
);

const LandingPage = () => {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section id="home" className="gradient-hero relative flex min-h-[90vh] flex-col items-center justify-center overflow-hidden px-4 text-center py-20">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03]"></div>
        
        {/* Floating Demo Elements */}
        <div className="absolute top-1/4 left-10 md:left-20 animate-float hidden lg:block opacity-60 pointer-events-none">
          <div className="glass-panel p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-rose-500/20 flex items-center justify-center"><AlertOctagon className="w-5 h-5 text-rose-400"/></div>
            <div className="text-left">
              <p className="text-sm font-bold text-white">Pothole Detected</p>
              <p className="text-xs text-rose-400">High Severity • 2 mins ago</p>
            </div>
          </div>
        </div>

        <div className="absolute bottom-1/4 right-10 md:right-20 animate-float hidden lg:block opacity-60 pointer-events-none" style={{ animationDelay: '2s' }}>
          <div className="glass-panel p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center"><CheckCircle2 className="w-5 h-5 text-emerald-400"/></div>
            <div className="text-left">
              <p className="text-sm font-bold text-white">Issue Resolved</p>
              <p className="text-xs text-emerald-400">Streetlight Fixed • Just now</p>
            </div>
          </div>
        </div>
        
        <div className="animate-fade-scale relative z-10 max-w-5xl mt-12 md:mt-0">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-primary-500/30 bg-primary-500/10 px-5 py-2 text-sm font-semibold text-primary-400 shadow-[0_0_20px_rgba(59,130,246,0.15)]">
            <span className="flex h-2.5 w-2.5 rounded-full bg-primary-500 animate-pulse shadow-[0_0_10px_rgba(59,130,246,0.8)]"></span>
            Next-Gen Smart City Platform
          </div>
          
          <h1 className="mb-8 text-5xl font-black tracking-tight text-white sm:text-7xl lg:text-[5.5rem] leading-[1.1]">
            Report City Hazards <br />
            <span className="gradient-text">With AI Precision</span>
          </h1>
          
          <p className="mx-auto mb-10 max-w-2xl text-lg text-slate-400 sm:text-xl font-light">
            Empower your community by reporting potholes, broken streetlights, and civic issues. 
            Our neural network analyzes the hazard and dispatches it instantly.
          </p>
          
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Link to="/submit" className="btn btn-primary btn-lg group text-lg px-8">
              Report Hazard 
              <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="relative px-4 py-32 sm:px-6 lg:px-8 bg-slate-950/50 border-t border-slate-800/50">
        <div className="mx-auto max-w-7xl">
          <div className="mb-20 text-center">
            <h2 className="text-3xl font-black text-white sm:text-5xl tracking-tight">How Civic-Eye Works</h2>
            <p className="mt-4 text-slate-400 text-lg">A seamless, automated pipeline from reporting to resolution.</p>
          </div>

          <div className="grid gap-8 md:grid-cols-4">
            <FeatureCard 
              icon={User}
              title="1. Citizen"
              description="See a hazard? Take a quick picture and submit a report with your precise GPS coordinates attached instantly."
              delay="0.1s"
            />
            <FeatureCard 
              icon={BrainCircuit}
              title="2. AI Detection"
              description="Our neural network automatically validates the image, detects the severity, and categorizes the hazard (e.g. pothole)."
              delay="0.3s"
            />
            <FeatureCard 
              icon={Building}
              title="3. Department Officer"
              description="The report is routed directly to the correct department officer for verification and assignment to a field team."
              delay="0.5s"
            />
            <FeatureCard 
              icon={CheckCircle2}
              title="4. Resolution"
              description="Get real-time status updates as the department resolves the civic complaint with visual proof of the fix."
              delay="0.7s"
            />
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="relative px-4 py-32 sm:px-6 lg:px-8 border-t border-slate-800/50">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-6 flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-500/10 text-primary-400 border border-primary-500/20">
              <Info className="h-8 w-8" />
            </div>
          </div>
          <h2 className="text-3xl font-black text-white sm:text-5xl tracking-tight mb-6">About Civic-Eye</h2>
          <p className="text-slate-400 text-lg leading-relaxed">
            Civic-Eye bridges the gap between citizens and municipal authorities. By leveraging advanced machine learning, we automatically classify infrastructural hazards and directly dispatch the data to the relevant Department Officers. Our platform ensures transparency, faster response times, and a safer community for everyone.
          </p>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="relative px-4 py-32 sm:px-6 lg:px-8 bg-slate-950/50 border-t border-slate-800/50 mb-16">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-6 flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-500/10 text-primary-400 border border-primary-500/20">
              <Mail className="h-8 w-8" />
            </div>
          </div>
          <h2 className="text-3xl font-black text-white sm:text-5xl tracking-tight mb-6">Contact Us</h2>
          <p className="text-slate-400 text-lg leading-relaxed mb-8">
            Have questions or want to implement Civic-Eye in your municipality? Reach out to our team.
          </p>
          <a href="mailto:support@civiceye.gov" className="btn btn-secondary btn-lg">
            support@civiceye.gov
          </a>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
