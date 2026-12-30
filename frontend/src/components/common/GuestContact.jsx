import React from 'react';

// Adapt guest contacts for the existing staff lists without creating login accounts.
export function withGuestContact(patient) {
  if (!patient?.guestPhone || patient.user) return patient;
  return { ...patient, user: {
    firstName: patient.guestFirstName, lastName: patient.guestLastName,
    mobileNumber: patient.guestPhone
  }};
}

export function withGuestAppointment(visit) {
  return { ...visit, patient: withGuestContact(visit.patient) };
}

export function GuestContact({ patient }) {
  if (!patient?.guestPhone) return null;
  return <span className="block text-slate-300 break-words">
    Age {patient.guestAge} {patient.gender && " · " + patient.gender} · {patient.guestPhone}<br />
    {[patient.addressLine,patient.city,patient.district,patient.state,patient.pincode].filter(Boolean).join(', ')}
  </span>;
}
