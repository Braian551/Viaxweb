import React, { useEffect, useState } from 'react';
import { FiDownload, FiExternalLink, FiFileText, FiRefreshCw } from 'react-icons/fi';
import { SESSION_EXPIRED_EVENT } from '../../../config/httpClient';
import { getConductorDocumentUrl } from '../services/empresaService';

const FILE_EXTENSIONS = {
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/avif': 'avif',
};

const EmpresaConductorFiles = ({ conductor }) => {
    const files = conductor.documentos;
    const [selected, setSelected] = useState(files[0]?.[2] || '');
    const [attempt, setAttempt] = useState(0);
    const [preview, setPreview] = useState(null);
    const [error, setError] = useState('');
    const [imageFailed, setImageFailed] = useState(false);

    useEffect(() => {
        if (!selected) return;
        const controller = new AbortController();
        let objectUrl = '';

        const load = async () => {
            setPreview(null);
            setError('');
            setImageFailed(false);
            try {
                const response = await fetch(getConductorDocumentUrl(conductor.conductor_id, selected), {
                    credentials: 'same-origin',
                    cache: 'no-store',
                    signal: controller.signal,
                });
                if (response.status === 401) {
                    globalThis.dispatchEvent?.(new Event(SESSION_EXPIRED_EVENT));
                    throw new Error('Tu sesión venció. Inicia sesión para continuar.');
                }
                if (response.status === 403) throw new Error('No tienes permiso para consultar este archivo.');
                if (!response.ok) throw new Error('No se pudo cargar el archivo.');
                const mime = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
                if (!FILE_EXTENSIONS[mime]) throw new Error('El formato del archivo no está disponible.');
                const blob = await response.blob();
                if (controller.signal.aborted) return;
                objectUrl = URL.createObjectURL(blob);
                setPreview({ tipo: selected, url: objectUrl, mime });
            } catch (failure) {
                if (!controller.signal.aborted) setError(failure.message || 'No se pudo cargar el archivo.');
            }
        };

        load();
        // Se cancela la lectura anterior y se libera el archivo al cambiar o cerrar el modal.
        return () => {
            controller.abort();
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [conductor.conductor_id, selected, attempt]);

    if (!files.length) {
        return <p className="empresa-conductors__dialog-empty">No hay archivos disponibles para consultar.</p>;
    }

    const current = files.find(([, , tipo]) => tipo === selected);
    const ready = preview?.tipo === selected ? preview : null;
    const filename = `${selected}.${ready ? FILE_EXTENSIONS[ready.mime] : 'bin'}`;

    return (
        <div className="empresa-conductors__viewer">
            <div className="empresa-conductors__file-list" role="group" aria-label="Documentos disponibles">
                {files.map(([label, , tipo]) => (
                    <button key={tipo} type="button" aria-pressed={selected === tipo}
                        onClick={() => { if (selected !== tipo) setSelected(tipo); }}>
                        <FiFileText aria-hidden="true" /> {label}
                    </button>
                ))}
            </div>
            <section className="empresa-conductors__preview" aria-label={`Vista previa de ${current?.[0] || 'documento'}`}>
                <div className="empresa-conductors__preview-header">
                    <strong>{current?.[0]}</strong>
                    {ready && (
                        <div className="empresa-conductors__preview-actions">
                            <a href={ready.url} target="_blank" rel="noopener noreferrer" aria-label="Abrir en otra pestaña" title="Abrir en otra pestaña">
                                <FiExternalLink aria-hidden="true" />
                            </a>
                            <a href={ready.url} download={filename} aria-label="Descargar archivo" title="Descargar archivo">
                                <FiDownload aria-hidden="true" />
                            </a>
                        </div>
                    )}
                </div>
                <div className="empresa-conductors__preview-content">
                    {error ? (
                        <div className="empresa-conductors__preview-message" role="alert">
                            <p>{error}</p>
                            <button type="button" className="empresa-conductors__text-button" onClick={() => setAttempt(value => value + 1)}>
                                <FiRefreshCw aria-hidden="true" /> Reintentar
                            </button>
                        </div>
                    ) : !ready ? (
                        <p className="empresa-conductors__preview-message" role="status">Cargando documento…</p>
                    ) : ready.mime === 'application/pdf' ? (
                        <iframe src={ready.url} title={`Documento PDF: ${current?.[0]}`} />
                    ) : imageFailed ? (
                        <p className="empresa-conductors__preview-message" role="alert">
                            No se pudo mostrar la imagen. Puedes abrirla en otra pestaña.
                        </p>
                    ) : (
                        <img src={ready.url} alt={`Documento: ${current?.[0]}`} onError={() => setImageFailed(true)} />
                    )}
                </div>
            </section>
        </div>
    );
};

export default EmpresaConductorFiles;
