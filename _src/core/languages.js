(function () {
  const D = {
    Dashboard: ['Dashboard', 'Panel'],
    Entradas: ['Income', 'Ingresos'],
    Gastos: ['Expenses', 'Gastos'],
    Cofrinhos: ['Piggy Banks', 'Alcancías'],
    'Histórico Central': ['Central History', 'Historial Central'],
    'Minhas Contas': ['My Accounts', 'Mis Cuentas'],
    Configurações: ['Settings', 'Configuración'],
    'Finanças Pessoais': ['Personal Finance', 'Finanzas Personales'],
    Ferramentas: ['Tools', 'Herramientas'],
    'Gerar PDF': ['Generate PDF', 'Generar PDF'],
    Sincronização: ['Sync', 'Sincronización'],
    'Exportar JSON': ['Export JSON', 'Exportar JSON'],
    'Exportar CSV': ['Export CSV', 'Exportar CSV'],
    'Importar JSON': ['Import JSON', 'Importar JSON'],
    'Importar extrato': ['Import statement', 'Importar extracto'],
    'PIN de acesso': ['Access PIN', 'PIN de acceso'],
    'Abrir menu': ['Open menu', 'Abrir menú'],
    'Visão geral do seu patrimônio e fluxo financeiro': [
      'Overview of your net worth and cash flow',
      'Resumen de tu patrimonio y flujo de dinero'
    ],
    'Saldo Líquido': ['Net Balance', 'Saldo Neto'],
    'Saldo líquido do mês': ['Net balance for the month', 'Saldo neto del mes'],
    'Saldo em cofrinhos': ['Balance in piggy banks', 'Saldo en alcancías'],
    'Em Cofrinhos': ['In Piggy Banks', 'En Alcancías'],
    'Clique para gerenciar entradas →': ['Click to manage income →', 'Haz clic para gestionar ingresos →'],
    'Clique para gerenciar gastos →': ['Click to manage expenses →', 'Haz clic para gestionar gastos →'],
    'Comparativo de Fluxo de Caixa': ['Cash Flow Comparison', 'Comparativo de Flujo de Caja'],
    'Entradas vs Gastos por Mês': ['Income vs Expenses by Month', 'Ingresos vs Gastos por Mes'],
    'Gastos por Categoria': ['Expenses by Category', 'Gastos por Categoría'],
    'Distribuição no período': ['Distribution in the period', 'Distribución en el período'],
    'Últimas Movimentações': ['Latest Transactions', 'Últimos Movimientos'],
    'Ver Histórico Completo →': ['View Full History →', 'Ver Historial Completo →'],
    'Todos os Meses': ['All Months', 'Todos los Meses'],
    'Nova Entrada': ['New Income', 'Nuevo Ingreso'],
    'Cadastrar Ganho / Receita': ['Register Earnings / Revenue', 'Registrar Ganancia / Ingreso'],
    Descrição: ['Description', 'Descripción'],
    'Descrição (opcional)': ['Description (optional)', 'Descripción (opcional)'],
    'Ex: Salário, Projeto Extra, YouTube...': [
      'E.g.: Salary, Side Project, YouTube...',
      'Ej.: Salario, Proyecto Extra, YouTube...'
    ],
    'Valor (R$)': ['Amount (R$)', 'Importe (R$)'],
    Valor: ['Amount', 'Importe'],
    'Data de Recebimento': ['Date Received', 'Fecha de Recepción'],
    Data: ['Date', 'Fecha'],
    'Categoria de Origem': ['Source Category', 'Categoría de Origen'],
    'Categoria / Origem': ['Category / Source', 'Categoría / Origen'],
    Categoria: ['Category', 'Categoría'],
    'Categoria / Detalhes': ['Category / Details', 'Categoría / Detalles'],
    'Registrar Entrada': ['Register Income', 'Registrar Ingreso'],
    'Registrar Gasto': ['Register Expense', 'Registrar Gasto'],
    'Lista de Entradas Cadastradas': ['List of Registered Income', 'Lista de Ingresos Registrados'],
    'Lista de Gastos Cadastrados': ['List of Registered Expenses', 'Lista de Gastos Registrados'],
    'Logo / Origem': ['Logo / Source', 'Logo / Origen'],
    'Logo / Categoria': ['Logo / Category', 'Logo / Categoría'],
    Ações: ['Actions', 'Acciones'],
    'Cadastrar Despesa / Saída': ['Register Expense / Outflow', 'Registrar Gasto / Salida'],
    'Novo Gasto': ['New Expense', 'Nuevo Gasto'],
    'Forma Pagamento': ['Payment Method', 'Forma de Pago'],
    'Forma de pagamento': ['Payment method', 'Forma de pago'],
    'Cartão Débito': ['Debit Card', 'Tarjeta de Débito'],
    Boleto: ['Bank Slip', 'Boleto'],
    Dinheiro: ['Cash', 'Efectivo'],
    'Ex: Supermercado, Uber, Curso...': [
      'E.g.: Groceries, Uber, Course...',
      'Ej.: Supermercado, Uber, Curso...'
    ],
    Alimentação: ['Food', 'Alimentación'],
    Transporte: ['Transport', 'Transporte'],
    Lazer: ['Leisure', 'Ocio'],
    Compras: ['Shopping', 'Compras'],
    Assinaturas: ['Subscriptions', 'Suscripciones'],
    Estudos: ['Studies', 'Estudios'],
    Contas: ['Bills', 'Cuentas'],
    Outros: ['Other', 'Otros'],
    Saúde: ['Health', 'Salud'],
    Salário: ['Salary', 'Salario'],
    'Serviços Extras': ['Extra Services', 'Servicios Extra'],
    Presentes: ['Gifts', 'Regalos'],
    Reembolsos: ['Refunds', 'Reembolsos'],
    Janeiro: ['January', 'Enero'],
    Fevereiro: ['February', 'Febrero'],
    Março: ['March', 'Marzo'],
    Abril: ['April', 'Abril'],
    Maio: ['May', 'Mayo'],
    Junho: ['June', 'Junio'],
    Julho: ['July', 'Julio'],
    Agosto: ['August', 'Agosto'],
    Setembro: ['September', 'Septiembre'],
    Outubro: ['October', 'Octubre'],
    Novembro: ['November', 'Noviembre'],
    Dezembro: ['December', 'Diciembre'],
    Mês: ['Month', 'Mes'],
    'Organização mensal': ['Monthly organization', 'Organización mensual'],
    'Acompanhe os cofrinhos e o resultado mensal (entradas menos gastos). O saldo líquido zera a cada mês. O mês inicial pode ser mudado em Configurações.':
      [
        'Track your piggy banks and the monthly result (income minus expenses). The net balance resets every month. The starting month can be changed in Settings.',
        'Sigue tus alcancías y el resultado mensual (ingresos menos gastos). El saldo neto se reinicia cada mes. El mes inicial se puede cambiar en Configuración.'
      ],
    'Consulte as movimentações de cada mês. O histórico fica registrado e o saldo acumulado segue para os meses seguintes.':
      [
        "Check each month's transactions. The history is kept and the accumulated balance carries over to the following months.",
        'Consulta los movimientos de cada mes. El historial queda registrado y el saldo acumulado pasa a los meses siguientes.'
      ],
    'Evolução financeira por mês': ['Monthly financial evolution', 'Evolución financiera por mes'],
    'Ajuste os valores guardados': ['Adjust the saved amounts', 'Ajusta los valores guardados'],
    'Cada cofrinho já é uma meta: defina o valor que quer alcançar e acompanhe o progresso.': [
      'Every piggy bank is already a goal: set the amount you want to reach and track your progress.',
      'Cada alcancía ya es una meta: define el valor que quieres alcanzar y sigue el progreso.'
    ],
    'Cofrinhos e metas': ['Piggy banks and goals', 'Alcancías y metas'],
    'Cofrinhos e Metas': ['Piggy Banks and Goals', 'Alcancías y Metas'],
    'Progresso Metas': ['Goals Progress', 'Progreso de Metas'],
    'Disponível livre': ['Free available', 'Disponible libre'],
    'Guardado / Reservado': ['Saved / Reserved', 'Ahorrado / Reservado'],
    'Entradas líquidas nos cofrinhos': ['Net deposits into piggy banks', 'Ingresos netos en alcancías'],
    'Novo Cofrinho': ['New Piggy Bank', 'Nueva Alcancía'],
    'Criar Cofrinho': ['Create Piggy Bank', 'Crear Alcancía'],
    'Nome do Cofrinho': ['Piggy Bank Name', 'Nombre de la Alcancía'],
    'Ex: Viagem, Reserva de Emergência': ['E.g.: Trip, Emergency Fund', 'Ej.: Viaje, Fondo de Emergencia'],
    'Ícone / Categoria': ['Icon / Category', 'Ícono / Categoría'],
    'Saldo Inicial (R$)': ['Initial Balance (R$)', 'Saldo Inicial (R$)'],
    'Saldo Atual (R$)': ['Current Balance (R$)', 'Saldo Actual (R$)'],
    'Meta a alcançar (R$)': ['Target amount (R$)', 'Meta a alcanzar (R$)'],
    'Ex: 15000': ['E.g.: 15000', 'Ej.: 15000'],
    'Data limite (opcional)': ['Deadline (optional)', 'Fecha límite (opcional)'],
    'Movimentar Cofrinho': ['Move Piggy Bank Funds', 'Mover Alcancía'],
    'Tipo de Operação': ['Operation Type', 'Tipo de Operación'],
    'Guardar (Adicionar do Saldo Líquido)': [
      'Deposit (Add from Net Balance)',
      'Guardar (Añadir del Saldo Neto)'
    ],
    'Resgatar (Retirar para o Saldo Líquido)': [
      'Withdraw (Return to Net Balance)',
      'Retirar (Devolver al Saldo Neto)'
    ],
    'Transferir para outro Cofrinho': ['Transfer to another Piggy Bank', 'Transferir a otra Alcancía'],
    'Cofrinho de Destino': ['Destination Piggy Bank', 'Alcancía de Destino'],
    'Ex: Aporte mensal': ['E.g.: Monthly contribution', 'Ej.: Aporte mensual'],
    'Observação / Descrição': ['Note / Description', 'Observación / Descripción'],
    'Histórico do Cofrinho': ['Piggy Bank History', 'Historial de la Alcancía'],
    'Histórico de Transações': ['Transaction History', 'Historial de Transacciones'],
    Movimentação: ['Transaction', 'Movimiento'],
    Tipo: ['Type', 'Tipo'],
    'Todos os Tipos': ['All Types', 'Todos los Tipos'],
    'Apenas Entradas': ['Income Only', 'Solo Ingresos'],
    'Apenas Gastos': ['Expenses Only', 'Solo Gastos'],
    Categorias: ['Categories', 'Categorías'],
    Etiquetas: ['Tags', 'Etiquetas'],
    'Todas as Categorias': ['All Categories', 'Todas las Categorías'],
    'Buscar por descrição...': ['Search by description...', 'Buscar por descripción...'],
    'Auditoria completa e busca de todas as movimentações': [
      'Full audit and search of all transactions',
      'Auditoría completa y búsqueda de todos los movimientos'
    ],
    Cancelar: ['Cancel', 'Cancelar'],
    Confirmar: ['Confirm', 'Confirmar'],
    Salvar: ['Save', 'Guardar'],
    Cofrinho: ['Piggy Bank', 'Alcancía'],
    Entrada: ['Income', 'Ingreso'],
    Gasto: ['Expense', 'Gasto'],
    'Entradas de Dinheiro': ['Money Income', 'Ingresos de Dinero'],
    'Gestão completa de recebimentos, salários e ganhos extras': [
      'Complete management of receipts, salaries and extra earnings',
      'Gestión completa de cobros, salarios y ganancias extra'
    ],
    'Lista de Gastos': ['Expense List', 'Lista de Gastos'],
    'Controle rigoroso de despesas e saídas operacionais': [
      'Strict control of expenses and operating outflows',
      'Control riguroso de gastos y salidas operativas'
    ],
    'Organize seus objetivos e acompanhe as movimentações por mês': [
      'Organize your goals and track transactions by month',
      'Organiza tus objetivos y sigue los movimientos por mes'
    ],
    'Saldo de cada banco e transferências entre contas': [
      'Balance of each bank and transfers between accounts',
      'Saldo de cada banco y transferencias entre cuentas'
    ],
    'Personalize o app, a segurança e os dados': [
      'Customize the app, security and data',
      'Personaliza la app, la seguridad y los datos'
    ],
    'Nenhuma entrada neste período.': ['No income in this period.', 'Ningún ingreso en este período.'],
    'Nenhum gasto neste período.': ['No expenses in this period.', 'Ningún gasto en este período.'],
    'Nenhum registro neste período.': ['No records in this period.', 'Ningún registro en este período.'],
    'Nenhum registro encontrado.': ['No records found.', 'No se encontraron registros.'],
    'Nenhum cofrinho criado. Guarde dinheiro com segurança.': [
      'No piggy banks yet. Save money safely.',
      'Aún no hay alcancías. Guarda dinero con seguridad.'
    ],
    'Nenhum histórico registrado.': ['No history recorded.', 'Sin historial registrado.'],
    'Nenhuma movimentação neste mês.': ['No transactions this month.', 'Ningún movimiento este mes.'],
    'Nenhuma movimentação registrada no período.': [
      'No transactions recorded in the period.',
      'Ningún movimiento registrado en el período.'
    ],
    'Ainda não há movimentações registradas neste período.': [
      'There are no transactions recorded in this period yet.',
      'Aún no hay movimientos registrados en este período.'
    ],
    'Sem gastos': ['No expenses', 'Sin gastos'],
    'Sem descrição': ['No description', 'Sin descripción'],
    'Sem conta': ['No account', 'Sin cuenta'],
    'Sem valor-alvo definido': ['No target set', 'Sin meta definida'],
    'Mês atual • aberto': ['Current month • open', 'Mes actual • abierto'],
    'Mês fechado • somente consulta': ['Closed month • view only', 'Mes cerrado • solo consulta'],
    'Status do mês': ['Month status', 'Estado del mes'],
    'Entradas nos cofrinhos': ['Deposits into piggy banks', 'Ingresos en alcancías'],
    'Saídas dos cofrinhos': ['Withdrawals from piggy banks', 'Salidas de alcancías'],
    'Progresso da meta': ['Goal progress', 'Progreso de la meta'],
    'Aporte Inicial': ['Initial Deposit', 'Aporte Inicial'],
    'Ajuste de saldo do cofrinho': ['Piggy bank balance adjustment', 'Ajuste de saldo de la alcancía'],
    'Resgate de Cofrinho': ['Piggy Bank Withdrawal', 'Retiro de Alcancía'],
    'Editar Cofrinho / Meta': ['Edit Piggy Bank / Goal', 'Editar Alcancía / Meta'],
    'Novo Cofrinho / Meta': ['New Piggy Bank / Goal', 'Nueva Alcancía / Meta'],
    'Backup JSON exportado com sucesso!': [
      'JSON backup exported successfully!',
      '¡Copia JSON exportada con éxito!'
    ],
    'CSV exportado!': ['CSV exported!', '¡CSV exportado!'],
    'Cadastre ao menos duas contas.': ['Register at least two accounts.', 'Registra al menos dos cuentas.'],
    'Cofrinho excluído.': ['Piggy bank deleted.', 'Alcancía eliminada.'],
    'Cofrinho removido': ['Piggy bank removed', 'Alcancía eliminada'],
    'Cofrinho salvo com sucesso!': ['Piggy bank saved successfully!', '¡Alcancía guardada con éxito!'],
    'Configuração salva!': ['Setting saved!', '¡Configuración guardada!'],
    'Conta adicionada!': ['Account added!', '¡Cuenta añadida!'],
    'Cópia anterior restaurada!': ['Previous copy restored!', '¡Copia anterior restaurada!'],
    'A cópia anterior está ilegível.': ['The previous copy is unreadable.', 'La copia anterior es ilegible.'],
    'Dados importados com sucesso!': ['Data imported successfully!', '¡Datos importados con éxito!'],
    'Erro ao ler o arquivo JSON.': ['Error reading the JSON file.', 'Error al leer el archivo JSON.'],
    'Escolha duas contas diferentes e um valor.': [
      'Choose two different accounts and an amount.',
      'Elige dos cuentas diferentes y un valor.'
    ],
    'Entrada registrada com sucesso!': ['Income registered successfully!', '¡Ingreso registrado con éxito!'],
    'Gasto registrado com sucesso!': ['Expense registered successfully!', '¡Gasto registrado con éxito!'],
    'Formato de arquivo JSON inválido.': ['Invalid JSON file format.', 'Formato de archivo JSON no válido.'],
    'Informe o nome do banco.': ['Enter the bank name.', 'Introduce el nombre del banco.'],
    'Informe um valor maior que zero.': [
      'Enter an amount greater than zero.',
      'Introduce un valor mayor que cero.'
    ],
    'Informe valor e descrição.': ['Enter amount and description.', 'Introduce valor y descripción.'],
    'Lançamento salvo!': ['Transaction saved!', '¡Movimiento guardado!'],
    'Logo atualizado!': ['Logo updated!', '¡Logo actualizado!'],
    'Movimentação concluída!': ['Transaction completed!', '¡Movimiento completado!'],
    'Muitas tentativas. Aguarde 30s.': ['Too many attempts. Wait 30s.', 'Demasiados intentos. Espera 30 s.'],
    'Não consegui ler essa imagem.': ["I couldn't read that image.", 'No pude leer esa imagen.'],
    'Não encontrei lançamentos. Use um extrato em PDF, CSV ou OFX.': [
      'No transactions found. Use a PDF, CSV or OFX statement.',
      'No encontré movimientos. Usa un extracto en PDF, CSV u OFX.'
    ],
    'Não foi possível salvar o PIN.': ['Could not save the PIN.', 'No se pudo guardar el PIN.'],
    'Não foi possível salvar! Exporte um backup.': [
      'Could not save! Export a backup.',
      '¡No se pudo guardar! Exporta una copia.'
    ],
    'Não há cópia anterior.': ['There is no previous copy.', 'No hay copia anterior.'],
    'O PIN precisa ter de 4 a 8 números.': [
      'The PIN must have 4 to 8 digits.',
      'El PIN debe tener de 4 a 8 números.'
    ],
    'PIN alterado!': ['PIN changed!', '¡PIN cambiado!'],
    'PIN atual': ['Current PIN', 'PIN actual'],
    'PIN atual incorreto.': ['Current PIN is incorrect.', 'El PIN actual es incorrecto.'],
    'PIN incorreto.': ['Incorrect PIN.', 'PIN incorrecto.'],
    'PIN removido.': ['PIN removed.', 'PIN eliminado.'],
    'Repita o novo PIN': ['Repeat the new PIN', 'Repite el nuevo PIN'],
    'Remover PIN': ['Remove PIN', 'Eliminar PIN'],
    'Alterar PIN': ['Change PIN', 'Cambiar PIN'],
    'Criar PIN': ['Create PIN', 'Crear PIN'],
    'Bloquear agora': ['Lock now', 'Bloquear ahora'],
    Desbloquear: ['Unlock', 'Desbloquear'],
    'Finanças bloqueadas': ['Finances locked', 'Finanzas bloqueadas'],
    'Registro atualizado!': ['Record updated!', '¡Registro actualizado!'],
    'Registro restaurado!': ['Record restored!', '¡Registro restaurado!'],
    'Registro removido.': ['Record removed.', 'Registro eliminado.'],
    Desfazer: ['Undo', 'Deshacer'],
    'Saldo ajustado!': ['Balance adjusted!', '¡Saldo ajustado!'],
    'Saldo insuficiente neste cofrinho!': [
      'Insufficient balance in this piggy bank!',
      '¡Saldo insuficiente en esta alcancía!'
    ],
    'Saldo insuficiente para transferir!': [
      'Insufficient balance to transfer!',
      '¡Saldo insuficiente para transferir!'
    ],
    'Selecione um cofrinho de destino.': [
      'Select a destination piggy bank.',
      'Selecciona una alcancía de destino.'
    ],
    'Transferência registrada!': ['Transfer registered!', '¡Transferencia registrada!'],
    'Valor inválido': ['Invalid amount', 'Valor no válido'],
    'Valor inválido.': ['Invalid amount.', 'Valor no válido.'],
    'Lendo o PDF...': ['Reading PDF...', 'Leyendo el PDF...'],
    'Todos os dados foram apagados. Use "Restaurar cópia anterior" para voltar.': [
      'All data was erased. Use "Restore previous copy" to go back.',
      'Todos los datos fueron borrados. Usa "Restaurar copia anterior" para volver.'
    ],
    'Nenhum registro válido encontrado no arquivo.': [
      'No valid records found in the file.',
      'No se encontraron registros válidos en el archivo.'
    ],
    Adicionar: ['Add', 'Añadir'],
    'Adicionar banco ou carteira': ['Add bank or wallet', 'Añadir banco o cartera'],
    'Adicione seus bancos abaixo para ver o saldo de cada um.': [
      "Add your banks below to see each one's balance.",
      'Añade tus bancos abajo para ver el saldo de cada uno.'
    ],
    'Ajustar saldo': ['Adjust balance', 'Ajustar saldo'],
    'Atribuir não muda o saldo que você definiu em cada conta.': [
      "Assigning doesn't change the balance you set on each account.",
      'Asignar no cambia el saldo que definiste en cada cuenta.'
    ],
    'Atribuir todos': ['Assign all', 'Asignar todos'],
    'Conta:': ['Account:', 'Cuenta:'],
    'Excluir conta': ['Delete account', 'Eliminar cuenta'],
    'Informe o saldo que aparece hoje no app do banco. O app calcula a diferença e corrige.': [
      'Enter the balance shown today in your bank app. The app calculates the difference and corrects it.',
      'Introduce el saldo que aparece hoy en la app del banco. La app calcula la diferencia y corrige.'
    ],
    'Total nas contas': ['Total in accounts', 'Total en cuentas'],
    Transferir: ['Transfer', 'Transferir'],
    'Transferir entre contas': ['Transfer between accounts', 'Transferir entre cuentas'],
    'Trocar logo': ['Change logo', 'Cambiar logo'],
    'Remover logo': ['Remove logo', 'Quitar logo'],
    'Salvar saldo': ['Save balance', 'Guardar saldo'],
    'Lançamento rápido': ['Quick entry', 'Movimiento rápido'],
    Lançamentos: ['Transactions', 'Movimientos'],
    'Salvar como modelo de um toque': ['Save as one-tap template', 'Guardar como plantilla de un toque'],
    'Remover modelo': ['Remove template', 'Quitar plantilla'],
    'Importar selecionados': ['Import selected', 'Importar seleccionados'],
    'Marcar todos': ['Select all', 'Marcar todos'],
    'possível duplicado': ['possible duplicate', 'posible duplicado'],
    Fechar: ['Close', 'Cerrar'],
    'Ocultar valores': ['Hide values', 'Ocultar valores'],
    Excluir: ['Delete', 'Eliminar'],
    Editar: ['Edit', 'Editar'],
    Perfil: ['Profile', 'Perfil'],
    'Nome exibido': ['Display name', 'Nombre mostrado'],
    'Aparece no menu e na aba do navegador': [
      'Shown in the menu and browser tab',
      'Se muestra en el menú y en la pestaña del navegador'
    ],
    Aparência: ['Appearance', 'Apariencia'],
    'Tamanho do texto': ['Text size', 'Tamaño del texto'],
    'Pequeno (90%)': ['Small (90%)', 'Pequeño (90%)'],
    'Normal (100%)': ['Normal (100%)', 'Normal (100%)'],
    'Grande (110%)': ['Large (110%)', 'Grande (110%)'],
    'Maior (125%)': ['Larger (125%)', 'Mayor (125%)'],
    'Ocultar valores ao abrir': ['Hide values on open', 'Ocultar valores al abrir'],
    'Borra os números do Dashboard (o olho ainda alterna)': [
      'Blurs the Dashboard numbers (the eye still toggles)',
      'Difumina los números del Panel (el ojo aún alterna)'
    ],
    Segurança: ['Security', 'Seguridad'],
    Ativo: ['Active', 'Activo'],
    Desativado: ['Disabled', 'Desactivado'],
    Gerenciar: ['Manage', 'Gestionar'],
    'Bloquear após inatividade': ['Lock after inactivity', 'Bloquear tras inactividad'],
    Nunca: ['Never', 'Nunca'],
    '1 minuto': ['1 minute', '1 minuto'],
    '5 minutos': ['5 minutes', '5 minutos'],
    '15 minutos': ['15 minutes', '15 minutos'],
    '30 minutos': ['30 minutes', '30 minutos'],
    'Só vale com o PIN ativo': ['Only applies with the PIN enabled', 'Solo vale con el PIN activo'],
    'Ative o PIN para usar': ['Enable the PIN to use', 'Activa el PIN para usar'],
    Finanças: ['Finance', 'Finanzas'],
    'Evolução mensal começa em': ['Monthly evolution starts in', 'La evolución mensual empieza en'],
    'Tabela de evolução na aba Cofrinhos': [
      'Evolution table in the Piggy Banks tab',
      'Tabla de evolución en la pestaña Alcancías'
    ],
    Backup: ['Backup', 'Copia de seguridad'],
    'Último backup': ['Last backup', 'Última copia'],
    'Lembrar de fazer backup': ['Remind me to back up', 'Recordar hacer copia'],
    'A cada 7 dias': ['Every 7 days', 'Cada 7 días'],
    'A cada 14 dias': ['Every 14 days', 'Cada 14 días'],
    'A cada 30 dias': ['Every 30 days', 'Cada 30 días'],
    Dados: ['Data', 'Datos'],
    'Cofrinhos / Contas': ['Piggy banks / Accounts', 'Alcancías / Cuentas'],
    'Espaço usado no navegador': ['Space used in browser', 'Espacio usado en el navegador'],
    'O limite costuma ser cerca de 5 MB': [
      'The limit is usually about 5 MB',
      'El límite suele ser de unos 5 MB'
    ],
    'Restaurar cópia anterior': ['Restore previous copy', 'Restaurar copia anterior'],
    'Apagar todos os dados': ['Delete all data', 'Borrar todos los datos'],
    'Seus dados ficam só neste navegador, sem servidor. As configurações entram no backup JSON; o PIN não.': [
      'Your data stays only in this browser, with no server. Settings are included in the JSON backup; the PIN is not.',
      'Tus datos se quedan solo en este navegador, sin servidor. La configuración entra en la copia JSON; el PIN no.'
    ],
    Tema: ['Theme', 'Tema'],
    'Automático segue o tema do aparelho': [
      'Automatic follows your device theme',
      'Automático sigue el tema del dispositivo'
    ],
    Escuro: ['Dark', 'Oscuro'],
    Claro: ['Light', 'Claro'],
    Automático: ['Automatic', 'Automático'],
    'Cor de destaque': ['Accent color', 'Color de énfasis'],
    Dourado: ['Gold', 'Dorado'],
    Azul: ['Blue', 'Azul'],
    Verde: ['Green', 'Verde'],
    Roxo: ['Purple', 'Morado'],
    Rosa: ['Pink', 'Rosa'],
    Laranja: ['Orange', 'Naranja'],
    Densidade: ['Density', 'Densidad'],
    Confortável: ['Comfortable', 'Cómoda'],
    Compacta: ['Compact', 'Compacta'],
    'Reduzir animações': ['Reduce animations', 'Reducir animaciones'],
    'Idioma e região': ['Language and region', 'Idioma y región'],
    Idioma: ['Language', 'Idioma'],
    Moeda: ['Currency', 'Moneda'],
    'Real brasileiro (BRL)': ['Brazilian real (BRL)', 'Real brasileño (BRL)'],
    'Dólar americano (USD)': ['US dollar (USD)', 'Dólar estadounidense (USD)'],
    'Euro (EUR)': ['Euro (EUR)', 'Euro (EUR)'],
    'Libra esterlina (GBP)': ['Pound sterling (GBP)', 'Libra esterlina (GBP)'],
    'Muda só o símbolo e o formato; os valores não são convertidos': [
      'Only changes the symbol and format; amounts are not converted',
      'Solo cambia el símbolo y el formato; los valores no se convierten'
    ],
    'Formato da data': ['Date format', 'Formato de fecha'],
    'DD/MM/AAAA': ['DD/MM/YYYY', 'DD/MM/AAAA'],
    'MM/DD/AAAA': ['MM/DD/YYYY', 'MM/DD/AAAA'],
    'AAAA-MM-DD': ['YYYY-MM-DD', 'AAAA-MM-DD'],
    'Tela inicial': ['Home screen', 'Pantalla de inicio'],
    'Aba aberta ao entrar no app': [
      'Tab opened when entering the app',
      'Pestaña que se abre al entrar en la app'
    ]
  };
  const RULES = [
    [/^(\d+) Registros$/, '$1 Records', '$1 Registros'],
    [
      /^(\d+) lançamentos de setembro e outubro importados!$/,
      '$1 transactions from September and October imported!',
      '¡$1 movimientos de septiembre y octubre importados!'
    ],
    [/^(\d+) lançamentos importados!$/, '$1 transactions imported!', '¡$1 movimientos importados!'],
    [/^Acumulado geral: (.*)$/, 'Overall total: $1', 'Acumulado general: $1'],
    [/^Ficará: (.*)$/, 'Will be: $1', 'Quedará: $1']
  ];
  const LOCALES = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' };
  const CUR = { BRL: 'pt-BR', USD: 'en-US', EUR: 'de-DE', GBP: 'en-GB' };
  const SHORT = {
    pt: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    es: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
  };
  const ATTRS = ['placeholder', 'title', 'aria-label'];
  let L = 'pt',
    C = 'BRL',
    sym = 'R$',
    busy = false,
    lastKey = '';
  const cfg = () => (typeof appState !== 'undefined' && appState.settings) || {};
  const symbolOf = (c) => {
    try {
      return new Intl.NumberFormat(CUR[c], { style: 'currency', currency: c })
        .formatToParts(0)
        .find((p) => p.type === 'currency').value;
    } catch (_) {
      return 'R$';
    }
  };
  function view(str) {
    if (str == null || str === '') return str;
    let out = String(str);
    if (L !== 'pt') {
      const k = out.trim();
      if (k) {
        const hit = D[k];
        if (hit) {
          const r = hit[L === 'en' ? 0 : 1];
          out = out.replace(k, () => r);
        } else {
          for (const [re, en, es] of RULES) {
            if (re.test(k)) {
              const r = k.replace(re, L === 'en' ? en : es);
              out = out.replace(k, () => r);
              break;
            }
          }
        }
      }
    }
    if (C !== 'BRL' && out.indexOf('(R$)') !== -1) out = out.split('(R$)').join('(' + sym + ')');
    return out;
  }
  window.__t = view;
  window.__locale = () => LOCALES[cfg().lang] || 'pt-BR';
  window.i18nMonthsShort = () => SHORT[cfg().lang] || SHORT.pt;
  const fmtCache = {};
  window.fmtMoney = function (v) {
    const c = CUR[cfg().currency] ? cfg().currency : 'BRL';
    const f =
      fmtCache[c] || (fmtCache[c] = new Intl.NumberFormat(CUR[c], { style: 'currency', currency: c }));
    return f.format(v || 0);
  };
  window.fmtDate = function (p) {
    const f = cfg().dateFmt;
    if (f === 'mdy') return `${p[1]}/${p[2]}/${p[0]}`;
    if (f === 'ymd') return `${p[0]}-${p[1]}-${p[2]}`;
    return `${p[2]}/${p[1]}/${p[0]}`;
  };
  const store = new WeakMap();
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
  function refreshNode(n) {
    const p = n.parentNode;
    if (!p || SKIP[p.nodeName]) return;
    const st = store.get(n);
    const base = st && n.data === st.out ? st.pt : n.data;
    const out = view(base);
    store.set(n, { pt: base, out });
    if (out !== n.data) n.data = out;
  }
  function refreshAttr(el, a) {
    if (!el.hasAttribute || !el.hasAttribute(a)) return;
    const m = el.__tr || (el.__tr = {}),
      cur = el.getAttribute(a),
      st = m[a];
    const base = st && cur === st.out ? st.pt : cur;
    const out = view(base);
    m[a] = { pt: base, out };
    if (out !== cur) el.setAttribute(a, out);
  }
  function scan(root) {
    if (root.nodeType === 3) {
      refreshNode(root);
      return;
    }
    if (root.nodeType !== 1) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(refreshNode);
    const els = [root, ...root.querySelectorAll('[placeholder],[title],[aria-label]')];
    els.forEach((el) => ATTRS.forEach((a) => refreshAttr(el, a)));
  }
  const mo = new MutationObserver((muts) => {
    if (busy) return;
    busy = true;
    try {
      muts.forEach((m) => {
        if (m.type === 'characterData') refreshNode(m.target);
        else if (m.type === 'attributes') refreshAttr(m.target, m.attributeName);
        else m.addedNodes.forEach(scan);
      });
    } finally {
      mo.takeRecords();
      busy = false;
    }
  });
  function fixTitle() {
    const parts = document.title.split(' | ');
    if (parts.length > 1) document.title = parts.slice(0, -1).join(' | ') + ' | ' + view('Finanças Pessoais');
  }
  window.i18nApply = function () {
    const S = cfg();
    L = ['pt', 'en', 'es'].includes(S.lang) ? S.lang : 'pt';
    C = CUR[S.currency] ? S.currency : 'BRL';
    sym = symbolOf(C);
    lastKey = L + C;
    document.documentElement.lang = { pt: 'pt-BR', en: 'en', es: 'es' }[L];
    busy = true;
    try {
      scan(document.body);
      fixTitle();
    } finally {
      mo.takeRecords();
      busy = false;
    }
    if (L !== 'pt' || C !== 'BRL')
      mo.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ATTRS
      });
    else mo.disconnect();
  };
  ['confirm', 'alert'].forEach((fn) => {
    const o = window[fn];
    window[fn] = function (m) {
      return o.call(window, view(m));
    };
  });
  const asOrig = window.applySettings;
  if (asOrig)
    window.applySettings = function (initial) {
      asOrig(initial);
      window.__applyTheme(cfg());
      if (initial !== true && (cfg().lang || 'pt') + (cfg().currency || 'BRL') !== lastKey)
        window.i18nApply();
      else fixTitle();
    };
  window.addEventListener('load', () => {
    window.__applyTheme(cfg());
    window.i18nApply();
    try {
      updateDashboard();
    } catch (_) {}
  });
})();
