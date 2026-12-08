import React, { useState } from 'react';
import { Plus, Edit2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, DataTable, Tabs } from '../components/common/Table';
import { Card, Badge } from '../components/common/Card';
import { Modal } from '../components/common/Modal';
import { Input, Select, FormRow, FormActions } from '../components/common/Form';
import { formatCurrency, formatDate, generateId } from '../utils/formatters';

const emptyEmployee = {
  name: '', position: '', department: 'Sales', phone: '', email: '',
  salary: 0, commission: 0, branchId: 'br_main', hireDate: '', isActive: true,
};

const Employees = () => {
  const { store, update, logActivity } = useStore();
  const { user } = useAuth();
  const [tab, setTab] = useState('profiles');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyEmployee);
  const [leaveModal, setLeaveModal] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ employeeId: '', type: 'Annual Leave', startDate: '', endDate: '', reason: '' });

  const openAdd = () => { setEditing(null); setForm({ ...emptyEmployee, hireDate: new Date().toISOString().split('T')[0] }); setModalOpen(true); };
  const openEdit = (e) => { setEditing(e.id); setForm(e); setModalOpen(true); };

  const handleSave = () => {
    if (!form.name) return;
    update((prev) => ({
      ...prev,
      employees: editing
        ? prev.employees.map((e) => (e.id === editing ? { ...e, ...form } : e))
        : [...prev.employees, { ...form, id: generateId('emp') }],
    }));
    logActivity(user.id, editing ? 'Employee updated' : 'Employee added', 'Employees', form.name);
    setModalOpen(false);
  };

  const submitLeave = () => {
    update((prev) => ({
      ...prev,
      leaveRequests: [{ id: generateId('lv'), ...leaveForm, status: 'pending' }, ...prev.leaveRequests],
    }));
    setLeaveModal(false);
  };

  const updateLeaveStatus = (id, status) => {
    update((prev) => ({
      ...prev,
      leaveRequests: prev.leaveRequests.map((l) => l.id === id ? { ...l, status } : l),
    }));
  };

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const employeeSales = (empName) => {
    const empUser = store.users.find((u) => u.name === empName);
    if (!empUser) return 0;
    return store.sales.filter((s) => s.soldBy === empUser.id).reduce((sum, s) => sum + s.total, 0);
  };

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'position', label: 'Position' },
    { key: 'department', label: 'Department' },
    { key: 'branch', label: 'Branch', render: (r) => store.branches.find((b) => b.id === r.branchId)?.name },
    { key: 'salary', label: 'Salary', render: (r) => formatCurrency(r.salary, store.settings.currency) },
    { key: 'commission', label: 'Commission', render: (r) => `${r.commission}%` },
    { key: 'sales', label: 'Sales', render: (r) => formatCurrency(employeeSales(r.name), store.settings.currency) },
    { key: 'actions', label: '', render: (r) => <button className="btn-icon" onClick={() => openEdit(r)}><Edit2 size={16} /></button> },
  ];

  return (
    <div>
      <PageHeader
        title="Employee Management"
        subtitle="Manage employee profiles, attendance, and leave"
        actions={
          <>
            <button className="btn btn-secondary" onClick={() => setLeaveModal(true)}>Request Leave</button>
            <button className="btn btn-primary" onClick={openAdd}><Plus size={18} /> Add Employee</button>
          </>
        }
      />

      <Tabs tabs={[
        { id: 'profiles', label: 'Profiles', count: store.employees.length },
        { id: 'attendance', label: 'Attendance', count: store.attendance.length },
        { id: 'leave', label: 'Leave', count: store.leaveRequests.length },
        { id: 'performance', label: 'Performance' },
      ]} active={tab} onChange={setTab} />

      {tab === 'profiles' && <Card><DataTable columns={columns} data={store.employees} /></Card>}
      {tab === 'attendance' && (
        <Card>
          <DataTable
            columns={[
              { key: 'date', label: 'Date', render: (r) => formatDate(r.date) },
              { key: 'employee', label: 'Employee', render: (r) => store.employees.find((e) => e.id === r.employeeId)?.name },
              { key: 'checkIn', label: 'Check In' },
              { key: 'checkOut', label: 'Check Out', render: (r) => r.checkOut || '—' },
              { key: 'status', label: 'Status', render: (r) => <Badge variant="success">{r.status}</Badge> },
            ]}
            data={store.attendance}
          />
        </Card>
      )}
      {tab === 'leave' && (
        <Card>
          <DataTable
            columns={[
              { key: 'employee', label: 'Employee', render: (r) => store.employees.find((e) => e.id === r.employeeId)?.name },
              { key: 'type', label: 'Type' },
              { key: 'startDate', label: 'From', render: (r) => formatDate(r.startDate) },
              { key: 'endDate', label: 'To', render: (r) => formatDate(r.endDate) },
              { key: 'status', label: 'Status', render: (r) => <Badge variant={r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'danger' : 'warning'}>{r.status}</Badge> },
              { key: 'actions', label: '', render: (r) => r.status === 'pending' && (
                <div className="action-btns">
                  <button className="btn btn-sm btn-success" onClick={() => updateLeaveStatus(r.id, 'approved')}>Approve</button>
                  <button className="btn btn-sm btn-danger" onClick={() => updateLeaveStatus(r.id, 'rejected')}>Reject</button>
                </div>
              )},
            ]}
            data={store.leaveRequests}
          />
        </Card>
      )}
      {tab === 'performance' && (
        <Card title="Sales by Employee">
          <div className="performance-grid">
            {store.employees.map((emp) => {
              const sales = employeeSales(emp.name);
              const commission = sales * (emp.commission / 100);
              return (
                <div key={emp.id} className="performance-card">
                  <h4>{emp.name}</h4>
                  <p>{emp.position}</p>
                  <div className="perf-stat"><span>Total Sales</span><strong>{formatCurrency(sales, store.settings.currency)}</strong></div>
                  <div className="perf-stat"><span>Commission ({emp.commission}%)</span><strong>{formatCurrency(commission, store.settings.currency)}</strong></div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Employee' : 'Add Employee'}>
        <Input label="Name" required value={form.name} onChange={(e) => set('name', e.target.value)} />
        <FormRow>
          <Input label="Position" value={form.position} onChange={(e) => set('position', e.target.value)} />
          <Select label="Department" value={form.department} onChange={(e) => set('department', e.target.value)}
            options={['Sales', 'Warehouse', 'Admin', 'Delivery']} />
        </FormRow>
        <FormRow>
          <Input label="Phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          <Input label="Email" value={form.email} onChange={(e) => set('email', e.target.value)} />
        </FormRow>
        <FormRow>
          <Input label="Salary" type="number" value={form.salary} onChange={(e) => set('salary', parseFloat(e.target.value) || 0)} />
          <Input label="Commission %" type="number" value={form.commission} onChange={(e) => set('commission', parseFloat(e.target.value) || 0)} />
        </FormRow>
        <Select label="Branch" value={form.branchId} onChange={(e) => set('branchId', e.target.value)}
          options={store.branches.map((b) => ({ value: b.id, label: b.name }))} />
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save</button>
        </FormActions>
      </Modal>

      <Modal isOpen={leaveModal} onClose={() => setLeaveModal(false)} title="Leave Request">
        <Select label="Employee" required value={leaveForm.employeeId} onChange={(e) => setLeaveForm({ ...leaveForm, employeeId: e.target.value })}
          options={store.employees.map((e) => ({ value: e.id, label: e.name }))} placeholder="Select employee" />
        <Select label="Leave Type" value={leaveForm.type} onChange={(e) => setLeaveForm({ ...leaveForm, type: e.target.value })}
          options={['Annual Leave', 'Sick Leave', 'Maternity Leave', 'Unpaid Leave']} />
        <FormRow>
          <Input label="Start Date" type="date" value={leaveForm.startDate} onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })} />
          <Input label="End Date" type="date" value={leaveForm.endDate} onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })} />
        </FormRow>
        <Input label="Reason" value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} />
        <FormActions>
          <button className="btn btn-secondary" onClick={() => setLeaveModal(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={submitLeave}>Submit</button>
        </FormActions>
      </Modal>
    </div>
  );
};

export default Employees;
