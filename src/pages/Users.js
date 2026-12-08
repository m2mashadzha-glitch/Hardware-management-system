import React, { useState } from 'react';
import { Plus, Edit2, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, SearchBar } from '../components/common/Table';
import { Card, Badge } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Input, Select, FormRow, FormActions } from '../components/common/Form';
import { generateId } from '../utils/formatters';
import { ROLE_LABELS, ROLES } from '../utils/constants';

const emptyUser = { username: '', password: '', name: '', email: '', role: ROLES.MANAGER, branchId: 'br_main', isActive: true };

const Users = () => {
  const { store, update, logActivity } = useStore();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyUser);

  const filtered = store.users.filter((u) => u.role !== ROLES.CUSTOMER && (!search || [u.name, u.username, u.email].some((field) => field && field.toLowerCase().includes(search.toLowerCase()))));

  const openAdd = () => { setEditing(null); setForm(emptyUser); setModalOpen(true); };
  const openEdit = (item) => { setEditing(item.id); setForm(item); setModalOpen(true); };

  const handleSave = () => {
    if (!form.username || !form.name) return;
    update((prev) => ({
      ...prev,
      users: editing
        ? prev.users.map((u) => (u.id === editing ? { ...u, ...form } : u))
        : [...prev.users, { ...form, id: generateId('usr') }],
    }));
    logActivity(user.id, editing ? 'User updated' : 'User added', 'Users', form.name);
    setModalOpen(false);
  };

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'username', label: 'Username' },
    { key: 'role', label: 'Role', render: (r) => <Badge>{ROLE_LABELS[r.role] || r.role}</Badge> },
    { key: 'email', label: 'Email' },
    { key: 'isActive', label: 'Status', render: (r) => <Badge variant={r.isActive ? 'success' : 'danger'}>{r.isActive ? 'Active' : 'Inactive'}</Badge> },
    { key: 'actions', label: 'Actions', render: (r) => <button className="btn-icon" onClick={() => openEdit(r)}><Edit2 size={16} /></button> },
  ];

  return (
    <div>
      <PageHeader title="User Management" subtitle="Create roles, manage access, and track activity" actions={<button className="btn btn-primary" onClick={openAdd}><Plus size={18} /> Add User</button>} />
      <Card>
        <SearchBar value={search} onChange={setSearch} placeholder="Search users..." />
        <DataTable columns={columns} data={filtered} />
      </Card>
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit User' : 'Add User'}>
        <FormRow>
          <Input label="Full Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Username" required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </FormRow>
        <FormRow>
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </FormRow>
        <FormRow>
          <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} options={Object.values(ROLES).filter((role) => role !== ROLES.CUSTOMER).map((role) => ({ value: role, label: ROLE_LABELS[role] }))} />
          <Select label="Branch" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} options={store.branches.map((b) => ({ value: b.id, label: b.name }))} />
        </FormRow>
        <label className="checkbox-label">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
          Active user
        </label>
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save User</button>
        </FormActions>
      </Modal>
    </div>
  );
};

export default Users;
