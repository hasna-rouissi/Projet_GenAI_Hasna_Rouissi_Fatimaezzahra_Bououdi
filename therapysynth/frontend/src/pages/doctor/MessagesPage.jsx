// frontend/src/pages/doctor/MessagesPage.jsx
import React, { useState } from 'react';
import { MessageSquare, Send, Search, User, Clock, Paperclip } from 'lucide-react';

const MessagesPage = () => {
  const [messages, setMessages] = useState([
    { id: 1, patient: 'Laila Errad', message: 'Bonjour docteur, comment allez-vous ?', time: '10:30', read: true },
    { id: 2, patient: 'Test Patient', message: 'J\'ai une question sur mon protocole', time: 'Hier', read: false },
  ]);

  const [selectedMessage, setSelectedMessage] = useState(null);
  const [newMessage, setNewMessage] = useState('');

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Messages</h1>
        <p className="text-gray-600 mb-8">Communiquez avec vos patients</p>

        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-3 h-[600px]">
            {/* Liste des conversations */}
            <div className="border-r border-gray-200">
              <div className="p-4 border-b border-gray-200">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Rechercher une conversation..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              
              <div className="overflow-y-auto h-[500px]">
                {messages.map(msg => (
                  <div
                    key={msg.id}
                    onClick={() => setSelectedMessage(msg)}
                    className={`p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer ${
                      selectedMessage?.id === msg.id ? 'bg-blue-50' : ''
                    } ${!msg.read ? 'bg-blue-50/50' : ''}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                          <User className="w-4 h-4 text-blue-600" />
                        </div>
                        <span className="font-medium">{msg.patient}</span>
                      </div>
                      <span className="text-xs text-gray-500">{msg.time}</span>
                    </div>
                    <p className="text-sm text-gray-600 truncate">{msg.message}</p>
                    {!msg.read && (
                      <div className="inline-flex items-center mt-2 px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                        Nouveau
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Zone de chat */}
            <div className="lg:col-span-2 flex flex-col">
              {selectedMessage ? (
                <>
                  {/* En-tête */}
                  <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold">
                        {selectedMessage.patient.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-gray-900">{selectedMessage.patient}</div>
                        <div className="text-sm text-gray-600">En ligne</div>
                      </div>
                    </div>
                    <button className="text-blue-600 hover:text-blue-800">
                      📋 Voir le dossier
                    </button>
                  </div>

                  {/* Messages */}
                  <div className="flex-1 p-4 overflow-y-auto space-y-4">
                    <div className="flex justify-start">
                      <div className="max-w-[70%]">
                        <div className="bg-gray-100 rounded-2xl rounded-tl-none p-4">
                          <p>{selectedMessage.message}</p>
                          <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {selectedMessage.time}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <div className="max-w-[70%]">
                        <div className="bg-blue-600 text-white rounded-2xl rounded-tr-none p-4">
                          <p>Bonjour, je vais bien merci. Et vous ?</p>
                          <div className="text-xs text-blue-200 mt-1">Maintenant</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Input message */}
                  <div className="p-4 border-t border-gray-200">
                    <div className="flex gap-2">
                      <button className="p-2 text-gray-600 hover:text-gray-900">
                        <Paperclip className="w-5 h-5" />
                      </button>
                      <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Écrivez votre message..."
                        className="flex-1 border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 flex items-center gap-2">
                        <Send className="w-4 h-4" />
                        Envoyer
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-medium text-gray-900 mb-2">
                      Sélectionnez une conversation
                    </h3>
                    <p className="text-gray-600">
                      Choisissez un patient pour commencer à discuter
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessagesPage;