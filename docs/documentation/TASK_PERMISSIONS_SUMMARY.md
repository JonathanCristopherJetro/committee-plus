# Task Permissions Summary

## 📋 Overview
This document outlines the permissions for task management based on user roles in the event management system.

## 👥 Role Hierarchy

1. **Owner** - Event creator (highest authority)
2. **Admin** - Event administrator
3. **Chair** - Event chairman
4. **Division Head** - Head of a specific division
5. **Staff** - Regular event member (lowest authority)

## 🔐 Task Permissions Matrix

| Action | Owner | Admin | Chair | Division Head | Staff |
|--------|-------|-------|-------|---------------|-------|
| **View Tasks** | ✅ All tasks | ✅ All tasks | ✅ All tasks | ✅ Division tasks only | ✅ Assigned tasks only |
| **Create Tasks** | ✅ Yes | ✅ Yes | ✅ Yes | ✅ In their division only | ❌ **NO** |
| **Update Tasks** | ✅ All tasks | ✅ All tasks | ✅ All tasks | ✅ Division tasks | ✅ Assigned tasks only |
| **Delete Tasks** | ✅ Yes | ✅ Yes | ✅ Yes | ✅ In their division | ❌ **NO** |

## 📝 Detailed Permissions

### View (SELECT)
- **Owner/Admin/Chair**: Can view ALL tasks in the event
- **Division Head**: Can view tasks in milestones belonging to their division
- **Staff**: Can ONLY view tasks that are assigned to them (`assigned_user_id = auth.uid()`)

### Create (INSERT)
- **Owner/Admin/Chair**: Can create tasks in ANY milestone
- **Division Head**: Can create tasks ONLY in milestones belonging to their division
- **Staff**: ❌ **CANNOT create tasks**

### Update (UPDATE)
- **Owner/Admin/Chair**: Can update ALL tasks in the event
- **Division Head**: Can update tasks in their division
- **Staff**: Can update ONLY tasks assigned to them (e.g., to mark as complete)

### Delete (DELETE)
- **Owner/Admin/Chair/Division Head**: Can delete tasks
- **Staff**: ❌ **CANNOT delete tasks**

## 🎯 Key Restrictions for Staff Role

Staff members have the most restricted permissions:

1. ❌ **Cannot create new tasks**
2. ❌ **Cannot delete tasks**
3. ✅ Can only **view** tasks assigned to them
4. ✅ Can only **update** tasks assigned to them (e.g., update status to "completed")

## 💡 Use Cases

### Staff Workflow:
1. Staff member is assigned a task by their Division Head or Chair
2. Staff can **view** the task details
3. Staff can **update** the task status (mark as in-progress, completed, etc.)
4. Staff **cannot** create new tasks
5. Staff **cannot** delete the task

### Division Head Workflow:
1. Division Head can **create** tasks within their division's milestones
2. Division Head can **assign** tasks to staff members
3. Division Head can **update** any task in their division
4. Division Head can **delete** tasks in their division
5. Division Head can **view** all tasks in their division

### Chair/Admin/Owner Workflow:
1. Full control over all tasks in the event
2. Can create, update, delete, and view all tasks
3. Can manage tasks across all divisions

## 🔧 Implementation

These permissions are enforced at the **database level** using PostgreSQL Row Level Security (RLS) policies in the `task_items` table.

The policies ensure that:
- Even if the frontend UI allows staff to attempt creating tasks, the database will reject the operation
- Security is maintained at the data layer, not just the UI layer

## 📅 Last Updated
December 4, 2025
