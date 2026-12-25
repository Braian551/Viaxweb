// La vinculación con una empresa no equivale a la aprobación de documentos.
const isTrue = (value) => value === true || value === 1 || value === '1' || value === 'true';
const normalized = (value) => typeof value === 'string' ? value.trim().toLowerCase() : '';

export const getDriverVerificationStatus = (driver = {}) => {
    const verification = normalized(driver.estado_operativo) || normalized(driver.estado_verificacion) || 'pendiente';
    const request = normalized(driver.estado_solicitud);
    const pendingRequest = isTrue(driver.es_solicitud_pendiente) || request === 'pendiente';

    let status = 'pendiente';
    if (!pendingRequest) {
        if (verification === 'rechazado' || (!isTrue(driver.esta_vinculado) && request === 'rechazada')) {
            status = 'rechazada';
        } else if (verification === 'aprobado' && driver.perfil_completo !== false) {
            status = 'aprobada';
        }
    }

    return { status, verification, pendingRequest };
};
