import React from 'react';
import { Home, Search, Library } from 'lucide-react';

export default function MobileNav({ activeView, setActiveView }) {
  const navItems = [
      { id: 'home', label: 'Home', Icon: Home },
          { id: 'search', label: 'Search', Icon: Search },
              { id: 'library', label: 'Your Library', Icon: Library }
                ];

                  return (
                      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-gradient-to-t from-black via-black/95 to-black/80 backdrop-blur-md border-t border-white/5 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
                            <div className="grid grid-cols-3 items-center">
                                    {navItems.map(({ id, label, Icon }) => {
                                              const isActive =
                                                          activeView === id || (id === 'library' && (activeView === 'liked' || activeView === 'playlist'));
                                                                    return (
                                                                                <button
                                                                                              key={id}
                                                                                                            onClick={() => setActiveView(id)}
                                                                                                                          className="flex flex-col items-center justify-center py-1 gap-0.5 cursor-pointer"
                                                                                                                                      >
                                                                                                                                                    <Icon
                                                                                                                                                                    className={`w-6 h-6 transition-colors ${
                                                                                                                                                                                      isActive ? 'text-white' : 'text-[#b3b3b3]'
                                                                                                                                                                                                      }`}
                                                                                                                                                                                                                      strokeWidth={isActive ? 2.4 : 1.8}
                                                                                                                                                                                                                                    />
                                                                                                                                                                                                                                                  <span
                                                                                                                                                                                                                                                                  className={`text-[11px] leading-tight transition-colors ${
                                                                                                                                                                                                                                                                                    isActive ? 'text-white font-semibold' : 'text-[#b3b3b3] font-normal'
                                                                                                                                                                                                                                                                                                    }`}
                                                                                                                                                                                                                                                                                                                  >
                                                                                                                                                                                                                                                                                                                                  {label}
                                                                                                                                                                                                                                                                                                                                                </span>
                                                                                                                                                                                                                                                                                                                                                            </button>
                                                                                                                                                                                                                                                                                                                                                                      );
                                                                                                                                                                                                                                                                                                                                                                              })}
                                                                                                                                                                                                                                                                                                                                                                                    </div>
                                                                                                                                                                                                                                                                                                                                                                                        </nav>
                                                                                                                                                                                                                                                                                                                                                                                          );
                                                                                                                                                                                                                                                                                                                                                                                          }
                                                                                                                                                                                                                                                                                                                                                                                          