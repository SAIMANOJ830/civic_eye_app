import React from 'react';

const StatCard = ({ title, value, color = 'primary', Icon, subtitle, subtitleColor = 'slate-500' }) => {
  // Use explicit tailwind classes to avoid dynamic class purging issues, or map them
  const colors = {
    primary: { border: 'border-t-primary-500', bg: 'bg-primary-500', text: 'text-primary-400' },
    amber: { border: 'border-t-amber-500', bg: 'bg-amber-500', text: 'text-amber-400' },
    emerald: { border: 'border-t-emerald-500', bg: 'bg-emerald-500', text: 'text-emerald-400' },
    rose: { border: 'border-t-rose-500', bg: 'bg-rose-500', text: 'text-rose-400' },
  };

  const selectedColor = colors[color] || colors.primary;

  return (
    <div className={`glass-panel p-6 border-t-4 ${selectedColor.border} relative overflow-hidden group`}>
      <div className={`absolute -right-6 -top-6 w-24 h-24 ${selectedColor.bg}/10 rounded-full blur-xl group-hover:${selectedColor.bg}/20 transition-all duration-500`}></div>
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-bold text-slate-400 uppercase tracking-wider">{title}</p>
          <h3 className="mt-2 text-4xl font-black text-white">{value}</h3>
        </div>
        {Icon && (
          <div className={`${selectedColor.bg}/10 border ${selectedColor.border}/20 p-2.5 rounded-xl shadow-inner group-hover:${selectedColor.bg}/20 transition-colors`}>
            <Icon className={`w-5 h-5 ${selectedColor.text}`} />
          </div>
        )}
      </div>
      {subtitle && (
        <div className={`mt-4 text-xs font-medium text-${subtitleColor}`}>
          {subtitle}
        </div>
      )}
    </div>
  );
};

export default StatCard;
