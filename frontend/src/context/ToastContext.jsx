import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext();

export const useToast = () => useContext(ToastContext);

const toastStyles = {
    success: 'bg-green-600',
    error: 'bg-red-600',
    info: 'bg-indigo-600'
};

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const removeToast = useCallback((id) => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, []);

    const notify = useCallback((message, type = 'info') => {
        const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
        const toast = { id, message, type };
        setToasts((prev) => [...prev, toast]);

        setTimeout(() => {
            removeToast(id);
        }, 3500);
    }, [removeToast]);

    const notifySuccess = useCallback((message) => notify(message, 'success'), [notify]);
    const notifyError = useCallback((message) => notify(message, 'error'), [notify]);

    const value = useMemo(() => ({
        notify,
        notifySuccess,
        notifyError
    }), [notify, notifySuccess, notifyError]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <div className="fixed top-4 right-4 z-[100] space-y-2 w-[min(92vw,360px)]">
                {toasts.map((toast) => (
                    <div
                        key={toast.id}
                        className={`${toastStyles[toast.type] || toastStyles.info} text-white shadow-lg rounded-xl px-4 py-3 text-sm font-medium flex items-start justify-between gap-3`}
                    >
                        <span>{toast.message}</span>
                        <button
                            type="button"
                            onClick={() => removeToast(toast.id)}
                            className="text-white/90 hover:text-white leading-none"
                            aria-label="Dismiss notification"
                        >
                            x
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
};
