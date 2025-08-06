// src/hooks/useSupabaseData.js
import { useState, useEffect, useCallback } from 'react'
import { 
  employeeService, 
  scheduleService, 
  vacationService, 
  holidayService, 
  dutyShiftService 
} from '../services/supabase'

export const useSupabaseData = () => {
  // Estados principais
  const [employees, setEmployees] = useState([])
  const [schedules, setSchedules] = useState({})
  const [vacations, setVacations] = useState({})
  const [holidays, setHolidays] = useState({})
  const [dutyShifts, setDutyShifts] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Configurações padrão
  const [maxCapacity, setMaxCapacity] = useState(10)
  const [targetOfficeCount, setTargetOfficeCount] = useState(6)

  // Função para converter Date para string
  const dateToString = (date) => {
    if (typeof date === 'string') return date
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  // Carregar dados iniciais
  const loadInitialData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      // Carregar funcionários
      const employeesData = await employeeService.getAll()
      const processedEmployees = employeesData.map(emp => ({
        ...emp,
        preferences: emp.preferences || {}
      }))
      setEmployees(processedEmployees)

      // Carregar feriados
      const holidaysData = await holidayService.getAll()
      const holidaysMap = {}
      holidaysData.forEach(holiday => {
        holidaysMap[holiday.date] = true
      })
      setHolidays(holidaysMap)

      // Carregar férias
      const vacationsData = await vacationService.getAll()
      const vacationsMap = {}
      vacationsData.forEach(vacation => {
        vacationsMap[vacation.employee_id] = {
          start: vacation.start_date,
          end: vacation.end_date
        }
      })
      setVacations(vacationsMap)

      // Carregar plantões
      const shiftsData = await dutyShiftService.getAll()
      const shiftsMap = {}
      shiftsData.forEach(shift => {
        shiftsMap[shift.date] = {
          type: shift.type,
          employeeIds: shift.employee_ids || []
        }
      })
      setDutyShifts(shiftsMap)

      // Carregar escalas do mês atual
      await loadSchedulesForMonth(new Date())

    } catch (err) {
      console.error('Erro ao carregar dados:', err)
      setError(`Erro ao carregar dados: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }, [])

  // Carregar escalas de um mês específico
  const loadSchedulesForMonth = useCallback(async (date) => {
    try {
      const year = date.getFullYear()
      const month = date.getMonth()
      const startDate = new Date(year, month, 1).toISOString().split('T')[0]
      const endDate = new Date(year, month + 1, 0).toISOString().split('T')[0]

      const schedulesData = await scheduleService.getByDateRange(startDate, endDate)
      
      const schedulesMap = {}
      schedulesData.forEach(schedule => {
        if (!schedulesMap[schedule.employee_id]) {
          schedulesMap[schedule.employee_id] = {}
        }
        schedulesMap[schedule.employee_id][schedule.date] = schedule.status
      })

      setSchedules(prev => ({ ...prev, ...schedulesMap }))
    } catch (err) {
      console.error('Erro ao carregar escalas:', err)
    }
  }, [])

  // Adicionar funcionário
  const addEmployee = useCallback(async (employeeData) => {
    try {
      const newEmployee = await employeeService.create({
        ...employeeData,
        preferences: employeeData.preferences || {}
      })
      setEmployees(prev => [...prev, newEmployee])
      return newEmployee
    } catch (err) {
      console.error('Erro ao adicionar funcionário:', err)
      throw err
    }
  }, [])

  // Atualizar funcionário
  const updateEmployee = useCallback(async (id, updates) => {
    try {
      const updatedEmployee = await employeeService.update(id, updates)
      setEmployees(prev => prev.map(emp => emp.id === id ? updatedEmployee : emp))
      return updatedEmployee
    } catch (err) {
      console.error('Erro ao atualizar funcionário:', err)
      throw err
    }
  }, [])

  // Deletar funcionário
  const deleteEmployee = useCallback(async (id) => {
    try {
      await employeeService.delete(id)
      setEmployees(prev => prev.filter(emp => emp.id !== id))
      
      // Limpar dados relacionados
      setSchedules(prev => {
        const newSchedules = { ...prev }
        delete newSchedules[id]
        return newSchedules
      })
      setVacations(prev => {
        const newVacations = { ...prev }
        delete newVacations[id]
        return newVacations
      })
    } catch (err) {
      console.error('Erro ao deletar funcionário:', err)
      throw err
    }
  }, [])

  // Definir escala de funcionário
  const setEmployeeSchedule = useCallback(async (employeeId, date, status) => {
    try {
      const dateStr = dateToString(date)
      
      if (status === null || status === undefined) {
        await scheduleService.delete(employeeId, dateStr)
      } else {
        await scheduleService.upsert({
          employee_id: employeeId,
          date: dateStr,
          status: status
        })
      }

      setSchedules(prev => ({
        ...prev,
        [employeeId]: {
          ...prev[employeeId],
          [dateStr]: status
        }
      }))
    } catch (err) {
      console.error('Erro ao salvar escala:', err)
      throw err
    }
  }, [])

  // Definir férias
  const setEmployeeVacation = useCallback(async (employeeId, startDate, endDate) => {
    try {
      await vacationService.set(employeeId, startDate, endDate)
      setVacations(prev => ({
        ...prev,
        [employeeId]: { start: startDate, end: endDate }
      }))
    } catch (err) {
      console.error('Erro ao definir férias:', err)
      throw err
    }
  }, [])

  // Remover férias
  const removeEmployeeVacation = useCallback(async (employeeId) => {
    try {
      await vacationService.remove(employeeId)
      setVacations(prev => {
        const newVacations = { ...prev }
        delete newVacations[employeeId]
        return newVacations
      })
    } catch (err) {
      console.error('Erro ao remover férias:', err)
      throw err
    }
  }, [])

  // Toggle feriado
  const toggleHoliday = useCallback(async (date) => {
    try {
      const dateStr = dateToString(date)
      
      if (holidays[dateStr]) {
        await holidayService.remove(dateStr)
        setHolidays(prev => {
          const newHolidays = { ...prev }
          delete newHolidays[dateStr]
          return newHolidays
        })
      } else {
        await holidayService.add(dateStr)
        setHolidays(prev => ({
          ...prev,
          [dateStr]: true
        }))
      }
    } catch (err) {
      console.error('Erro ao alterar feriado:', err)
      throw err
    }
  }, [holidays])

  // Atualizar plantão
  const updateDutyShift = useCallback(async (date, type, employeeIds) => {
    try {
      const dateStr = dateToString(date)
      
      if (!employeeIds || employeeIds.length === 0) {
        await dutyShiftService.remove(dateStr)
        setDutyShifts(prev => {
          const newShifts = { ...prev }
          delete newShifts[dateStr]
          return newShifts
        })
      } else {
        await dutyShiftService.upsert(dateStr, type, employeeIds)
        setDutyShifts(prev => ({
          ...prev,
          [dateStr]: { type, employeeIds }
        }))
      }
    } catch (err) {
      console.error('Erro ao atualizar plantão:', err)
      throw err
    }
  }, [])

  // Carregar dados quando o hook inicializar
  useEffect(() => {
    loadInitialData()
  }, [loadInitialData])

  return {
    // Estados
    employees,
    schedules,
    vacations,
    holidays,
    dutyShifts,
    loading,
    error,
    maxCapacity,
    targetOfficeCount,
    
    // Funções de configuração
    setMaxCapacity,
    setTargetOfficeCount,
    
    // Funções de dados
    loadSchedulesForMonth,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    setEmployeeSchedule,
    setEmployeeVacation,
    removeEmployeeVacation,
    toggleHoliday,
    updateDutyShift,
    refetchData: loadInitialData
  }
}