// src/services/supabase.js
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL
const supabaseKey = process.env.REACT_APP_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Variáveis de ambiente do Supabase não configuradas!')
}

export const supabase = createClient(supabaseUrl, supabaseKey)

// Funções para funcionários
export const employeeService = {
  async getAll() {
    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .order('name')
    
    if (error) throw error
    return data || []
  },

  async create(employee) {
    const { data, error } = await supabase
      .from('employees')
      .insert([employee])
      .select()
    
    if (error) throw error
    return data[0]
  },

  async update(id, updates) {
    const { data, error } = await supabase
      .from('employees')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
    
    if (error) throw error
    return data[0]
  },

  async delete(id) {
    const { error } = await supabase
      .from('employees')
      .delete()
      .eq('id', id)
    
    if (error) throw error
    return true
  }
}

// Funções para escalas
export const scheduleService = {
  async getByDateRange(startDate, endDate) {
    const { data, error } = await supabase
      .from('schedules')
      .select('*')
      .gte('date', startDate)
      .lte('date', endDate)
    
    if (error) throw error
    return data || []
  },

  async upsert(schedule) {
    const { data, error } = await supabase
      .from('schedules')
      .upsert([{
        ...schedule,
        updated_at: new Date().toISOString()
      }])
      .select()
    
    if (error) throw error
    return data[0]
  },

  async delete(employeeId, date) {
    const { error } = await supabase
      .from('schedules')
      .delete()
      .eq('employee_id', employeeId)
      .eq('date', date)
    
    if (error) throw error
    return true
  }
}

// Funções para férias
export const vacationService = {
  async getAll() {
    const { data, error } = await supabase
      .from('vacations')
      .select('*')
    
    if (error) throw error
    return data || []
  },

  async set(employeeId, startDate, endDate) {
    // Primeiro remove férias existentes
    await supabase
      .from('vacations')
      .delete()
      .eq('employee_id', employeeId)

    // Depois insere as novas
    const { data, error } = await supabase
      .from('vacations')
      .insert([{
        employee_id: employeeId,
        start_date: startDate,
        end_date: endDate
      }])
      .select()
    
    if (error) throw error
    return data[0]
  },

  async remove(employeeId) {
    const { error } = await supabase
      .from('vacations')
      .delete()
      .eq('employee_id', employeeId)
    
    if (error) throw error
    return true
  }
}

// Funções para feriados
export const holidayService = {
  async getAll() {
    const { data, error } = await supabase
      .from('holidays')
      .select('*')
      .order('date')
    
    if (error) throw error
    return data || []
  },

  async add(date, description = '') {
    const { data, error } = await supabase
      .from('holidays')
      .insert([{ date, description }])
      .select()
    
    if (error) throw error
    return data[0]
  },

  async remove(date) {
    const { error } = await supabase
      .from('holidays')
      .delete()
      .eq('date', date)
    
    if (error) throw error
    return true
  }
}

// Funções para plantões
export const dutyShiftService = {
  async getAll() {
    const { data, error } = await supabase
      .from('duty_shifts')
      .select('*')
      .order('date')
    
    if (error) throw error
    return data || []
  },

  async upsert(date, type, employeeIds) {
    const { data, error } = await supabase
      .from('duty_shifts')
      .upsert([{
        date,
        type,
        employee_ids: employeeIds,
        updated_at: new Date().toISOString()
      }])
      .select()
    
    if (error) throw error
    return data[0]
  },

  async remove(date) {
    const { error } = await supabase
      .from('duty_shifts')
      .delete()
      .eq('date', date)
    
    if (error) throw error
    return true
  }
}