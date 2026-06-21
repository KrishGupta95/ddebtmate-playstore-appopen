import { supabase } from './supabase';

const AVATAR_COLORS = [
  '#7C5CFC',
  '#22C55E',
  '#F59E0B',
  '#EF4444',
  '#06B6D4',
  '#EC4899',
  '#8B5CF6',
  '#14B8A6',
];

function colorFromId(id = '') {
  const total = String(id)
    .split('')
    .reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return AVATAR_COLORS[total % AVATAR_COLORS.length];
}

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function mapContact(row) {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name || '',
    phone: row.phone || '',
    createdAt: row.created_at,
    initials: getInitials(row.name),
    avatarColor: colorFromId(row.id),
  };
}

function mapReturn(row, amount = Number(row.amount) || 0) {
  return {
    id: row.id,
    transactionId: row.id,
    amount,
    returnedAt: row.created_at,
    note: row.reason || row.notes || null,
  };
}

function getStatus(entry) {
  if (entry.amountReturned >= entry.amountLent) return 'paid';
  if (entry.amountReturned > 0) return 'partial';
  if (entry.dueDate && new Date(entry.dueDate) < new Date()) return 'overdue';
  return 'pending';
}

function mapLentRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    contactId: row.contact_id,
    amountLent: Number(row.amount) || 0,
    amountReturned: 0,
    note: row.reason || row.notes || null,
    dueDate: null,
    createdAt: row.created_at,
    returns: [],
    status: 'pending',
  };
}

function buildEntries(rows) {
  const byContact = new Map();

  rows.forEach((row) => {
    const list = byContact.get(row.contact_id) || [];
    list.push(row);
    byContact.set(row.contact_id, list);
  });

  const entries = [];

  byContact.forEach((contactRows, contactId) => {
    const lentEntries = contactRows
      .filter((row) => row.type === 'lent')
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
      .map(mapLentRow);

    const returnedRows = contactRows
      .filter((row) => row.type === 'returned')
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

    returnedRows.forEach((row) => {
      let remaining = Number(row.amount) || 0;

      for (const entry of lentEntries) {
        if (remaining <= 0) break;
        const pending = entry.amountLent - entry.amountReturned;
        if (pending <= 0) continue;

        const applied = Math.min(pending, remaining);
        entry.amountReturned += applied;
        entry.returns.push(mapReturn(row, applied));
        remaining -= applied;
      }

      if (remaining > 0) {
        lentEntries.push({
          id: `return_${row.id}`,
          userId: row.user_id,
          contactId,
          amountLent: 0,
          amountReturned: remaining,
          note: null,
          dueDate: null,
          createdAt: row.created_at,
          returns: [mapReturn(row, remaining)],
          status: 'paid',
        });
      }
    });

    lentEntries.forEach((entry) => {
      entry.status = getStatus(entry);
      entry.returns.sort((a, b) => new Date(b.returnedAt) - new Date(a.returnedAt));
      entries.push(entry);
    });
  });

  return entries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function getUserId(explicitUserId) {
  if (explicitUserId) return explicitUserId;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) throw error;
  if (!user?.id) throw new Error('No authenticated user');
  return user.id;
}

export const dataService = {
  async getContacts(userId) {
    const uid = await getUserId(userId);
    const { data, error } = await supabase
      .from('contacts')
      .select('id,user_id,name,phone,created_at')
      .eq('user_id', uid)
      .order('name', { ascending: true });

    if (error) throw error;
    return (data || []).map(mapContact);
  },

  async getTransactions(userId) {
    const uid = await getUserId(userId);
    const { data, error } = await supabase
      .from('transactions')
      .select('id,user_id,contact_id,type,amount,reason,notes,created_at')
      .eq('user_id', uid)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getEntries(userId) {
    const rows = await this.getTransactions(userId);
    return buildEntries(rows);
  },

  async addContact(contactData, userId) {
    const uid = await getUserId(userId);
    const { data, error } = await supabase
      .from('contacts')
      .insert({
        user_id: uid,
        name: contactData.name.trim(),
        phone: contactData.phone || null,
      })
      .select('id,user_id,name,phone,created_at')
      .single();

    if (error) throw error;
    return mapContact(data);
  },

  async updateContact(id, updates, userId) {
    const uid = await getUserId(userId);
    const payload = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.phone !== undefined) payload.phone = updates.phone || null;

    const { data, error } = await supabase
      .from('contacts')
      .update(payload)
      .eq('id', id)
      .eq('user_id', uid)
      .select('id,user_id,name,phone,created_at')
      .single();

    if (error) throw error;
    return mapContact(data);
  },

  async deleteContact(id, userId) {
    const uid = await getUserId(userId);
    const { error: transactionError } = await supabase
      .from('transactions')
      .delete()
      .eq('contact_id', id)
      .eq('user_id', uid);

    if (transactionError) throw transactionError;

    const { error } = await supabase
      .from('contacts')
      .delete()
      .eq('id', id)
      .eq('user_id', uid);

    if (error) throw error;
  },

  async addEntry(entryData, userId) {
    const uid = await getUserId(userId);
    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: uid,
        contact_id: entryData.contactId,
        type: 'lent',
        amount: Number(entryData.amountLent),
        reason: entryData.note || null,
        notes: null,
      })
      .select('id,user_id,contact_id,type,amount,reason,notes,created_at')
      .single();

    if (error) throw error;
    return mapLentRow(data);
  },

  async updateEntry(id, updates, userId) {
    const uid = await getUserId(userId);
    const payload = {};
    if (updates.amountLent !== undefined) payload.amount = Number(updates.amountLent);
    if (updates.note !== undefined) payload.reason = updates.note || null;

    const { data, error } = await supabase
      .from('transactions')
      .update(payload)
      .eq('id', id)
      .eq('user_id', uid)
      .eq('type', 'lent')
      .select('id,user_id,contact_id,type,amount,reason,notes,created_at')
      .single();

    if (error) throw error;
    return mapLentRow(data);
  },

  async deleteEntry(id, userId) {
    const uid = await getUserId(userId);
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', uid);

    if (error) throw error;
  },

  async recordReturn(entryId, returnData, userId) {
    const uid = await getUserId(userId);
    const { data: entry, error: entryError } = await supabase
      .from('transactions')
      .select('contact_id')
      .eq('id', entryId)
      .eq('user_id', uid)
      .eq('type', 'lent')
      .single();

    if (entryError) throw entryError;

    await this.recordContactReturn(entry.contact_id, returnData, uid);
    const entries = await this.getEntries(uid);
    return entries.find((item) => item.id === entryId);
  },

  async markFullyPaid(entryId, userId) {
    const uid = await getUserId(userId);
    const entries = await this.getEntries(uid);
    const entry = entries.find((item) => item.id === entryId);
    if (!entry) throw new Error('Entry not found');

    const pending = entry.amountLent - entry.amountReturned;
    if (pending <= 0) return entry;

    await this.recordContactReturn(
      entry.contactId,
      { amount: pending, note: 'Marked as paid' },
      uid
    );

    const updatedEntries = await this.getEntries(uid);
    return updatedEntries.find((item) => item.id === entryId);
  },

  async recordContactReturn(contactId, returnData, userId) {
    const uid = await getUserId(userId);
    const { error } = await supabase.from('transactions').insert({
      user_id: uid,
      contact_id: contactId,
      type: 'returned',
      amount: Number(returnData.amount),
      reason: returnData.note || null,
      notes: null,
    });

    if (error) throw error;

    const entries = await this.getEntries(uid);
    return entries.filter((entry) => entry.contactId === contactId);
  },

  async markContactFullyPaid(contactId, userId) {
    const uid = await getUserId(userId);
    const entries = await this.getEntries(uid);
    const pending = entries
      .filter((entry) => entry.contactId === contactId)
      .reduce((sum, entry) => sum + Math.max(0, entry.amountLent - entry.amountReturned), 0);

    if (pending <= 0) {
      return entries.filter((entry) => entry.contactId === contactId);
    }

    await this.recordContactReturn(
      contactId,
      { amount: pending, note: 'Marked all paid' },
      uid
    );

    const updatedEntries = await this.getEntries(uid);
    return updatedEntries.filter((entry) => entry.contactId === contactId);
  },

  async clearAll(userId) {
    const uid = await getUserId(userId);
    const { error: transactionError } = await supabase
      .from('transactions')
      .delete()
      .eq('user_id', uid);

    if (transactionError) throw transactionError;

    const { error } = await supabase.from('contacts').delete().eq('user_id', uid);
    if (error) throw error;
  },

  subscribe(userId, onChange) {
    const channelName = `debtmate-data:${userId}:${Date.now()}`;

    // Remove any stale channels for this user to prevent
    // "cannot add postgres_changes callbacks after subscribe()" error
    const staleChannels = supabase
      .getChannels()
      .filter((ch) => ch.topic.startsWith(`realtime:debtmate-data:${userId}`));
    staleChannels.forEach((ch) => supabase.removeChannel(ch));

    return supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'contacts',
          filter: `user_id=eq.${userId}`,
        },
        onChange
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'transactions',
          filter: `user_id=eq.${userId}`,
        },
        onChange
      )
      .subscribe();
  },
};
