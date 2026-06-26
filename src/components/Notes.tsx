import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { BookOpen, Plus, Trash2, Edit3, X, Check } from "lucide-react";
import { collection, addDoc, onSnapshot, query, where, updateDoc, deleteDoc, doc, orderBy } from "firebase/firestore";
import { db } from "../services/firebase";

export default function Notes({ userProfile, language }: { userProfile: any, language: "vi" | "en" }) {
  const [notes, setNotes] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    if (!userProfile?.uid) return;
    const q = query(
      collection(db, "notes"),
      where("userId", "==", userProfile.uid),
      orderBy("createdAt", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setNotes(data);
    });
    return () => unsub();
  }, [userProfile]);

  const handleAddNote = async () => {
    if (!newTitle.trim() || !newContent.trim() || !userProfile?.uid) return;
    try {
      await addDoc(collection(db, "notes"), {
        userId: userProfile.uid,
        title: newTitle,
        content: newContent,
        createdAt: new Date().toISOString()
      });
      setNewTitle("");
      setNewContent("");
      setIsAdding(false);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm(language === "vi" ? "Bạn muốn xoá ghi chú này?" : "Delete this note?")) {
      await deleteDoc(doc(db, "notes", id));
    }
  };

  const handleUpdate = async (id: string, title: string, content: string) => {
    await updateDoc(doc(db, "notes", id), { title, content });
    setEditingId(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <BookOpen className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
          <h1 className="text-2xl font-black text-slate-800 dark:text-white">
            {language === "vi" ? "Ghi chú cá nhân" : "My Notes"}
          </h1>
        </div>
        {!isAdding && (
          <button 
            onClick={() => setIsAdding(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            {language === "vi" ? "Tạo ghi chú" : "New Note"}
          </button>
        )}
      </div>

      {isAdding && (
        <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-700 mb-8">
          <input 
            type="text" 
            placeholder={language === "vi" ? "Tiêu đề ghi chú..." : "Note title..."}
            className="w-full bg-transparent text-xl font-bold border-none outline-none text-slate-800 dark:text-white placeholder-slate-400 mb-4"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <textarea 
            placeholder={language === "vi" ? "Nội dung ghi chú..." : "Note content..."}
            className="w-full bg-transparent text-base border-none outline-none text-slate-600 dark:text-slate-300 placeholder-slate-400 resize-none min-h-[150px]"
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
          />
          <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
            <button onClick={() => setIsAdding(false)} className="px-4 py-2 rounded-xl text-slate-500 font-bold hover:bg-slate-50 dark:hover:bg-slate-700">
              {language === "vi" ? "Hủy" : "Cancel"}
            </button>
            <button onClick={handleAddNote} className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700">
              {language === "vi" ? "Lưu ghi chú" : "Save Note"}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {notes.map(note => (
            <motion.div 
              key={note.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-amber-50 dark:bg-slate-800 p-6 rounded-3xl shadow-sm border border-amber-100 dark:border-slate-700 flex flex-col group"
            >
              {editingId === note.id ? (
                <EditNoteForm note={note} onSave={(t, c) => handleUpdate(note.id, t, c)} onCancel={() => setEditingId(null)} lang={language} />
              ) : (
                <>
                  <div className="flex-1">
                    <h3 className="font-bold text-lg text-slate-800 dark:text-white mb-2">{note.title}</h3>
                    <p className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap text-sm line-clamp-6">{note.content}</p>
                  </div>
                  <div className="flex items-center justify-between mt-6 pt-4 border-t border-amber-200/50 dark:border-slate-700">
                    <span className="text-xs text-slate-400">
                      {new Date(note.createdAt).toLocaleDateString(language === "vi" ? "vi-VN" : "en-US")}
                    </span>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setEditingId(note.id)} className="p-1.5 text-indigo-600 hover:bg-indigo-100 dark:hover:bg-slate-700 rounded-lg">
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(note.id)} className="p-1.5 text-rose-600 hover:bg-rose-100 dark:hover:bg-slate-700 rounded-lg">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function EditNoteForm({ note, onSave, onCancel, lang }: any) {
  const [t, setT] = useState(note.title);
  const [c, setC] = useState(note.content);
  return (
    <div className="flex flex-col h-full">
      <input 
        value={t} onChange={e => setT(e.target.value)} 
        className="font-bold text-lg bg-white/50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded p-2 mb-2 w-full outline-none"
      />
      <textarea 
        value={c} onChange={e => setC(e.target.value)} 
        className="flex-1 text-sm bg-white/50 dark:bg-slate-900 border border-slate-200 dark:border-slate-600 rounded p-2 mb-4 w-full outline-none resize-none min-h-[100px]"
      />
      <div className="flex justify-end gap-2 mt-auto">
        <button onClick={onCancel} className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300">
          <X className="w-4 h-4" />
        </button>
        <button onClick={() => onSave(t, c)} className="p-1.5 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600">
          <Check className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
