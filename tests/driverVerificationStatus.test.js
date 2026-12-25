import test from 'node:test';
import assert from 'node:assert/strict';
import { getDriverVerificationStatus } from '../src/features/empresa/utils/driverVerificationStatus.js';

test('una solicitud pendiente prevalece sobre la vinculación y aprobación anteriores', () => {
    const result = getDriverVerificationStatus({
        esta_vinculado: true, estado_solicitud: 'pendiente', estado_verificacion: 'aprobado',
    });
    assert.equal(result.status, 'pendiente');
    assert.equal(result.pendingRequest, true);
});

test('un perfil enviado a revisión sigue pendiente aunque ya esté vinculado', () => {
    const result = getDriverVerificationStatus({ esta_vinculado: true, estado_verificacion: 'en_revision' });
    assert.equal(result.status, 'pendiente');
    assert.equal(result.verification, 'en_revision');
});

test('solo la verificación explícita y completa muestra aprobación', () => {
    assert.equal(getDriverVerificationStatus({ esta_vinculado: true }).status, 'pendiente');
    assert.equal(getDriverVerificationStatus({ estado_verificacion: 'aprobado', perfil_completo: false }).status, 'pendiente');
    assert.equal(getDriverVerificationStatus({ estado_operativo: 'aprobado', perfil_completo: true }).status, 'aprobada');
});

test('distingue el rechazo de la solicitud del estado de un conductor vinculado', () => {
    assert.equal(getDriverVerificationStatus({ estado_solicitud: 'rechazada' }).status, 'rechazada');
    assert.equal(getDriverVerificationStatus({
        esta_vinculado: true, estado_solicitud: 'rechazada', estado_verificacion: 'en_revision',
    }).status, 'pendiente');
    assert.equal(getDriverVerificationStatus({ estado_verificacion: 'rechazado' }).status, 'rechazada');
});
